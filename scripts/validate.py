#!/usr/bin/env python3
"""Validation des données HORIZON (SPEC.md §8, §5 bis). Bibliothèque standard uniquement.

Usage :
    python scripts/validate.py               # validation hors ligne
    python scripts/validate.py --check-urls  # vérifie aussi que chaque URL répond (réseau)

Code de sortie 0 si aucune erreur (les avertissements ne bloquent pas), 1 sinon.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

DOMAINS = {
    "ia", "maths-info", "crypto-securite", "physique", "quantique", "biologie-sante", "longevite",
    "neuro", "energie", "espace", "materiaux-chimie", "climat-environnement", "robotique",
}
GOAL_DOMAINS = DOMAINS | {"sante", "civilisation"}
STATUSES = {"confirme", "revendique", "rumeur", "refute"}
AI = {"centrale", "partielle", "aucune", "inconnue"}
SOURCE_TYPES = {"primaire", "presse", "expert"}
SCORE_PARTS = {"rupture": 3, "ampleur": 3, "solidite": 2, "resonance": 2}
GOAL_CATEGORIES = {"realiste", "ambitieux", "fou", "ridicule"}
GOAL_STATUSES = {"atteint", "imminent", "en-progres", "lointain", "speculatif"}
RUN_TYPES = {"quotidien", "backfill", "correction", "objectifs", "modeles"}
MODEL_KINDS = {"generaliste", "specialiste"}
MODEL_BASIS = {"mesure", "estime"}
EXPECTED_BASIS = {"annonce", "rumeur", "pari"}
MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")

ID_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*$")
GOAL_ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

ADV_REQUIRED = [
    "id", "title", "date", "added_at", "domains", "status", "status_history", "ai_involvement",
    "score", "summary", "why_major", "deep_dive", "caveats", "sources", "tags",
]
GOAL_REQUIRED = [
    "id", "name", "domain", "category", "description", "progress_mode", "progress_percent", "status",
    "milestones", "justification", "eta_estimate", "last_updated", "history",
]

errors: list[str] = []
warnings: list[str] = []
unsourced_pending: list[str] = []  # jalons non atteints sans source : simple information, résumée en une ligne


def err(where: str, msg: str) -> None:
    errors.append(f"{where} : {msg}")


def warn(where: str, msg: str) -> None:
    warnings.append(f"{where} : {msg}")


def empty(v) -> bool:
    return v is None or (isinstance(v, (str, list, dict)) and len(v) == 0) or (isinstance(v, str) and not v.strip())


def valid_date(s) -> bool:
    if not isinstance(s, str) or not DATE_RE.match(s):
        return False
    try:
        datetime.strptime(s, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def load(name: str):
    path = DATA / name
    try:
        with path.open(encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        err(name, "fichier introuvable")
    except json.JSONDecodeError as e:
        err(name, f"JSON invalide (ligne {e.lineno}, colonne {e.colno}) : {e.msg}")
    return None


def check_url(where: str, url) -> None:
    if not isinstance(url, str) or not url.startswith("https://"):
        err(where, f"URL absente ou non https : {url!r}")


def check_advances(adv_doc, goal_ids: set[str], today: str) -> list[dict]:
    if not isinstance(adv_doc, dict) or not isinstance(adv_doc.get("advances"), list):
        err("advances.json", "clé 'advances' (liste) manquante")
        return []
    advances = adv_doc["advances"]
    seen = Counter(a.get("id") for a in advances if isinstance(a, dict))
    for dup, n in seen.items():
        if n > 1:
            err("advances.json", f"id en double : {dup} ({n} fois)")

    per_month: dict[str, list[dict]] = defaultdict(list)
    for i, a in enumerate(advances):
        where = f"advances[{i}]"
        if not isinstance(a, dict):
            err(where, "l'entrée n'est pas un objet")
            continue
        aid = a.get("id")
        if isinstance(aid, str):
            where = f"avancée {aid}"
        for f in ADV_REQUIRED:
            if f not in a or empty(a[f]):
                err(where, f"champ obligatoire manquant ou vide : {f}")
        m = ID_RE.match(aid) if isinstance(aid, str) else None
        if not m:
            err(where, "id au mauvais format (attendu AAAA-MM-JJ-slug en minuscules)")
        d = a.get("date")
        if not valid_date(d):
            err(where, f"date invalide : {d!r}")
        else:
            if m and m.group(1) != d:
                err(where, f"le préfixe de l'id ({m.group(1)}) ne correspond pas à la date ({d})")
            if d < "2026-01-01":
                err(where, "date antérieure au 1er janvier 2026")
            if d > today:
                err(where, f"date dans le futur ({d})")
            per_month[d[:7]].append(a)
        if not valid_date(a.get("added_at")):
            err(where, f"added_at invalide : {a.get('added_at')!r}")
        elif valid_date(d) and a["added_at"] < d:
            err(where, "added_at est antérieur à la date de l'avancée")

        doms = a.get("domains")
        if not isinstance(doms, list) or not doms:
            err(where, "domains doit être une liste non vide")
        else:
            bad = [x for x in doms if x not in DOMAINS]
            if bad:
                err(where, f"domaines inconnus : {bad}")
            if len(set(doms)) != len(doms):
                err(where, "domaine en double")

        st = a.get("status")
        if st not in STATUSES:
            err(where, f"status invalide : {st!r}")
        if a.get("ai_involvement") not in AI:
            err(where, f"ai_involvement invalide : {a.get('ai_involvement')!r}")

        hist = a.get("status_history")
        if isinstance(hist, list) and hist:
            prev = ""
            for j, h in enumerate(hist):
                hw = f"{where} status_history[{j}]"
                if not isinstance(h, dict):
                    err(hw, "pas un objet")
                    continue
                if h.get("status") not in STATUSES:
                    err(hw, f"status invalide : {h.get('status')!r}")
                if not valid_date(h.get("date")):
                    err(hw, f"date invalide : {h.get('date')!r}")
                else:
                    if h["date"] < prev:
                        err(hw, "les dates de l'historique ne sont pas dans l'ordre")
                    if h["date"] > today:
                        err(hw, "date dans le futur")
                    prev = h["date"]
                if empty(h.get("note")):
                    err(hw, "note manquante")
                if "source" in h:
                    check_url(hw, h["source"])
            if isinstance(hist[-1], dict) and hist[-1].get("status") != st:
                err(where, f"le dernier status_history ({hist[-1].get('status')}) ne correspond pas à status ({st})")
        elif "status_history" in a:
            err(where, "status_history doit être une liste non vide")

        sc = a.get("score")
        if isinstance(sc, dict):
            bd = sc.get("breakdown")
            if not isinstance(bd, dict) or set(bd) != set(SCORE_PARTS):
                err(where, f"score.breakdown doit contenir exactement {sorted(SCORE_PARTS)}")
            else:
                for k, mx in SCORE_PARTS.items():
                    v = bd[k]
                    if not isinstance(v, int) or isinstance(v, bool) or not 0 <= v <= mx:
                        err(where, f"score.breakdown.{k} = {v!r} hors de 0..{mx}")
                total = sc.get("total")
                s = sum(v for v in bd.values() if isinstance(v, int))
                if total != s:
                    err(where, f"score.total ({total}) ≠ somme du breakdown ({s})")
                if isinstance(total, int) and total < 7:
                    err(where, f"score.total = {total} < 7 (seuil d'entrée)")
        elif "score" in a:
            err(where, "score doit être un objet")

        srcs = a.get("sources")
        if isinstance(srcs, list):
            if not any(isinstance(s, dict) and s.get("type") == "primaire" for s in srcs):
                err(where, "aucune source de type 'primaire'")
            urls = Counter()
            for j, s in enumerate(srcs):
                sw = f"{where} sources[{j}]"
                if not isinstance(s, dict):
                    err(sw, "pas un objet")
                    continue
                if empty(s.get("title")):
                    err(sw, "titre manquant")
                if s.get("type") not in SOURCE_TYPES:
                    err(sw, f"type invalide : {s.get('type')!r}")
                check_url(sw, s.get("url"))
                urls[s.get("url")] += 1
            for u, n in urls.items():
                if n > 1:
                    warn(where, f"source en double : {u}")

        for j, n in enumerate(a.get("numbers") or []):
            if not isinstance(n, dict) or empty(n.get("label")) or empty(n.get("value")):
                err(f"{where} numbers[{j}]", "label et value obligatoires")

        for j, gi in enumerate(a.get("goals_impacted") or []):
            gw = f"{where} goals_impacted[{j}]"
            if not isinstance(gi, dict) or empty(gi.get("goal_id")):
                err(gw, "goal_id manquant")
            elif gi["goal_id"] not in goal_ids:
                err(gw, f"goal_id inconnu dans goals.json : {gi['goal_id']}")

        if not isinstance(a.get("tags"), list):
            err(where, "tags doit être une liste")

    for month, items in sorted(per_month.items()):
        n = len(items)
        if n > 12:
            warn(f"mois {month}", f"{n} entrées (> 12) : le filtre est-il assez sévère ?")
        elif n < 3 and month != today[:7]:
            warn(f"mois {month}", f"seulement {n} entrée(s) (< 3)")
        elif n < 3:
            warn(f"mois {month}", f"seulement {n} entrée(s) (< 3) — mois en cours")
        rumors = sum(1 for a in items if a.get("status") == "rumeur")
        if rumors > 2:
            warn(f"mois {month}", f"{rumors} rumeurs (maximum conseillé : 2)")
        if n > 10:
            low = [a.get("id") for a in sorted(items, key=lambda x: x.get("added_at", ""))[10:]
                   if isinstance(a.get("score"), dict) and a["score"].get("total", 0) < 9]
            if low:
                warn(f"mois {month}", f"entrées au-delà de la 10e avec un score < 9 : {low}")
    return advances


def check_goals(goal_doc, today: str) -> set[str]:
    if not isinstance(goal_doc, dict) or not isinstance(goal_doc.get("goals"), list):
        err("goals.json", "clé 'goals' (liste) manquante")
        return set()
    goals = goal_doc["goals"]
    ids = Counter(g.get("id") for g in goals if isinstance(g, dict))
    for dup, n in ids.items():
        if n > 1:
            err("goals.json", f"id d'objectif en double : {dup}")
    for i, g in enumerate(goals):
        where = f"goals[{i}]"
        if not isinstance(g, dict):
            err(where, "pas un objet")
            continue
        if isinstance(g.get("id"), str):
            where = f"objectif {g['id']}"
            if not GOAL_ID_RE.match(g["id"]):
                err(where, "id au mauvais format (minuscules, chiffres, tirets)")
        for f in GOAL_REQUIRED:
            if f not in g or (empty(g[f]) and f != "progress_percent"):
                err(where, f"champ obligatoire manquant ou vide : {f}")
        if g.get("domain") not in GOAL_DOMAINS:
            err(where, f"domain inconnu : {g.get('domain')!r}")
        if g.get("category") not in GOAL_CATEGORIES:
            err(where, f"category invalide : {g.get('category')!r}")
        if g.get("status") not in GOAL_STATUSES:
            err(where, f"status invalide : {g.get('status')!r}")
        p = g.get("progress_percent")
        if not isinstance(p, (int, float)) or isinstance(p, bool) or not 0 <= p <= 100:
            err(where, f"progress_percent hors de 0..100 : {p!r}")
            p = None
        if not valid_date(g.get("last_updated")):
            err(where, f"last_updated invalide : {g.get('last_updated')!r}")
        elif g["last_updated"] > today:
            err(where, "last_updated dans le futur")

        ms = g.get("milestones")
        mode = g.get("progress_mode")
        if mode not in ("milestones", "metric"):
            err(where, f"progress_mode invalide : {mode!r}")
        if isinstance(ms, list):
            if mode == "milestones" and not 4 <= len(ms) <= 8:
                warn(where, f"{len(ms)} jalons (SPEC : 4 à 8)")
            total_w = done_w = 0.0
            for j, m in enumerate(ms):
                mw = f"{where} milestones[{j}]"
                if not isinstance(m, dict):
                    err(mw, "pas un objet")
                    continue
                if empty(m.get("label")):
                    err(mw, "label manquant")
                if not isinstance(m.get("done"), bool):
                    err(mw, "done doit être true ou false")
                w = m.get("weight")
                if not isinstance(w, (int, float)) or isinstance(w, bool) or w <= 0:
                    err(mw, f"weight doit être un nombre > 0 : {w!r}")
                    w = 0
                total_w += w
                if m.get("done"):
                    done_w += w
                    if not valid_date(m.get("date")) and not re.match(r"^\d{4}(-\d{2})?$", str(m.get("date", ""))):
                        err(mw, "un jalon atteint doit être daté (AAAA, AAAA-MM ou AAAA-MM-JJ)")
                    if empty(m.get("source")):
                        err(mw, "un jalon atteint doit avoir une source")
                if "source" in m and not empty(m.get("source")):
                    check_url(mw, m["source"])
                elif not m.get("done"):
                    unsourced_pending.append(mw)
                d = m.get("date")
                if m.get("done") and isinstance(d, str) and d[:10] > today:
                    err(mw, "jalon marqué atteint avec une date future")
            if mode == "milestones" and p is not None and total_w > 0:
                expected = done_w / total_w * 100
                if abs(expected - p) > 1:
                    err(where, f"progress_percent = {p} mais les jalons donnent {expected:.1f} (tolérance ±1)")
        if mode == "metric":
            mt = g.get("metric")
            if not isinstance(mt, dict):
                err(where, "mode metric sans objet 'metric'")
            else:
                for f in ("current_value", "target_value", "unit"):
                    if f not in mt or empty(mt[f]):
                        err(where, f"metric.{f} manquant")
                if "source" in mt:
                    check_url(where + " metric", mt["source"])
                else:
                    err(where, "metric.source manquant : la mesure doit être sourcée")

        hist = g.get("history")
        if isinstance(hist, list) and hist:
            prev = ""
            for j, h in enumerate(hist):
                hw = f"{where} history[{j}]"
                if not isinstance(h, dict):
                    err(hw, "pas un objet")
                    continue
                if not valid_date(h.get("date")):
                    err(hw, f"date invalide : {h.get('date')!r}")
                else:
                    if h["date"] < prev:
                        err(hw, "historique pas dans l'ordre chronologique")
                    prev = h["date"]
                hp = h.get("percent")
                if not isinstance(hp, (int, float)) or not 0 <= hp <= 100:
                    err(hw, f"percent invalide : {hp!r}")
                if empty(h.get("reason")):
                    err(hw, "reason manquant")
            if p is not None and isinstance(hist[-1], dict) and hist[-1].get("percent") != p:
                err(where, f"le dernier history.percent ({hist[-1].get('percent')}) ≠ progress_percent ({p})")
    return set(ids)


def check_updates(doc, adv_ids: set[str], goal_ids: set[str]) -> None:
    if not isinstance(doc, dict) or not isinstance(doc.get("runs"), list):
        err("updates.json", "clé 'runs' (liste) manquante")
        return
    for i, r in enumerate(doc["runs"]):
        where = f"updates.runs[{i}]"
        if not isinstance(r, dict):
            err(where, "pas un objet")
            continue
        if not valid_date(r.get("date")):
            err(where, f"date invalide : {r.get('date')!r}")
        if r.get("type") not in RUN_TYPES:
            err(where, f"type inconnu : {r.get('type')!r} (attendu : {sorted(RUN_TYPES)})")
        for aid in r.get("added") or []:
            if aid not in adv_ids:
                err(where, f"added référence une avancée inconnue : {aid}")
        for c in r.get("status_changes") or []:
            if not isinstance(c, dict) or c.get("id") not in adv_ids:
                err(where, f"status_changes référence une avancée inconnue : {c}")
            elif c.get("from") not in STATUSES or c.get("to") not in STATUSES:
                err(where, f"status_changes avec un statut invalide : {c}")
        for gid in r.get("goals_changed") or []:
            if gid not in goal_ids:
                err(where, f"goals_changed référence un objectif inconnu : {gid}")
        if empty(r.get("note")):
            warn(where, "note vide")


def check_goal_history_links(goal_doc, adv_ids: set[str]) -> None:
    for g in (goal_doc or {}).get("goals", []):
        for h in g.get("history", []) if isinstance(g, dict) else []:
            if isinstance(h, dict) and h.get("advance_id") and h["advance_id"] not in adv_ids:
                err(f"objectif {g.get('id')}", f"history.advance_id inconnu : {h['advance_id']}")


def check_sources(where: str, srcs) -> None:
    if not isinstance(srcs, list) or not srcs:
        err(where, "au moins une source requise")
        return
    for i, s in enumerate(srcs):
        sw = f"{where} source[{i}]"
        if not isinstance(s, dict):
            err(sw, "doit être un objet")
            continue
        if empty(s.get("title")):
            err(sw, "titre manquant")
        check_url(sw, s.get("url"))
        if s.get("type") not in SOURCE_TYPES:
            err(sw, f"type invalide : {s.get('type')!r}")
    if not any(isinstance(s, dict) and s.get("type") == "primaire" for s in srcs):
        err(where, "aucune source « primaire »")


def check_models(doc, adv_ids: set[str], goal_ids: set[str], today: str) -> None:
    """data/models.json : modèles d'IA (sorties) et sorties attendues (pronostics)."""
    if not isinstance(doc, dict) or not isinstance(doc.get("models"), list) or not isinstance(doc.get("expected"), list):
        err("models.json", "doit contenir les listes « models » et « expected »")
        return
    seen = set()
    model_ids = {m.get("id") for m in doc["models"] if isinstance(m, dict)}
    for i, m in enumerate(doc["models"]):
        where = f"modèle {m.get('id', i) if isinstance(m, dict) else i}"
        if not isinstance(m, dict):
            err(where, "doit être un objet")
            continue
        for k in ("id", "name", "org", "date", "kind", "field", "level", "level_basis", "summary", "highlight", "sources"):
            if empty(m.get(k)) and m.get(k) != 0:
                err(where, f"champ « {k} » manquant ou vide")
        mid = m.get("id")
        if not isinstance(mid, str) or not GOAL_ID_RE.match(mid):
            err(where, "id invalide (minuscules, chiffres, tirets)")
        elif mid in seen:
            err(where, "id en double")
        seen.add(mid)
        if not valid_date(m.get("date")):
            err(where, "date invalide (AAAA-MM-JJ)")
        elif m["date"] > today:
            err(where, "date dans le futur (une sortie à venir va dans « expected »)")
        if m.get("kind") not in MODEL_KINDS:
            err(where, f"kind invalide : {m.get('kind')!r}")
        if m.get("level") not in (1, 2, 3, 4, 5, 6):
            err(where, "level doit être un entier de 1 à 6")
        if m.get("level_basis") not in MODEL_BASIS:
            err(where, f"level_basis invalide : {m.get('level_basis')!r}")
        for k in ("open_weights", "reference"):
            if not isinstance(m.get(k), bool):
                err(where, f"« {k} » doit être true ou false")
        h = m.get("horizon_hours")
        if h is not None and (not isinstance(h, (int, float)) or isinstance(h, bool) or h <= 0):
            err(where, "horizon_hours doit être un nombre > 0 ou null")
        if h is not None and not any(isinstance(s, dict) and "metr.org" in str(s.get("url")) for s in m.get("sources", [])):
            err(where, "horizon_hours sans source METR")
        ret = m.get("retired")
        if ret is not None:
            if not isinstance(ret, dict) or not valid_date(ret.get("date")) or not isinstance(ret.get("note"), str) or not ret["note"].strip():
                err(where, "retired doit être {date, note, sources, replaced_by?}")
            else:
                if isinstance(m.get("date"), str) and ret["date"] < m["date"]:
                    err(where, "retired.date avant la date de sortie")
                rb = ret.get("replaced_by")
                if rb is not None and rb not in model_ids:
                    err(where, f"retired.replaced_by inconnu : {rb}")
                check_sources(where + " (retrait)", ret.get("sources"))
        if m.get("reference") is False and isinstance(m.get("date"), str) and m["date"] < "2026-01-01":
            warn(where, "sortie d'avant 2026 qui n'est pas marquée comme repère (reference)")
        for a in m.get("advance_ids", []):
            if a not in adv_ids:
                err(where, f"advance_id inconnu : {a}")
        for g in m.get("goal_ids", []):
            if g not in goal_ids:
                err(where, f"goal_id inconnu : {g}")
        check_sources(where, m.get("sources"))
    seen_e = set()
    for i, e in enumerate(doc["expected"]):
        where = f"sortie attendue {e.get('id', i) if isinstance(e, dict) else i}"
        if not isinstance(e, dict):
            err(where, "doit être un objet")
            continue
        for k in ("id", "name", "org", "basis", "eta", "expect", "reason"):
            if empty(e.get(k)):
                err(where, f"champ « {k} » manquant ou vide")
        if e.get("id") in seen_e:
            err(where, "id en double")
        seen_e.add(e.get("id"))
        if e.get("basis") not in EXPECTED_BASIS:
            err(where, f"basis invalide : {e.get('basis')!r}")
        if not isinstance(e.get("eta"), str) or not MONTH_RE.match(e["eta"]):
            err(where, "eta doit être un mois AAAA-MM")
        for g in e.get("goal_ids", []):
            if g not in goal_ids:
                err(where, f"goal_id inconnu : {g}")
        if e.get("basis") in ("annonce", "rumeur"):
            check_sources(where, e.get("sources"))
        r = e.get("released")
        if r is not None:
            if not isinstance(r, dict) or not valid_date(r.get("date")):
                err(where, "released doit être {date, model_id}")
            elif r.get("model_id") and r["model_id"] not in seen:
                err(where, f"released.model_id inconnu : {r['model_id']}")


def collect_urls(adv, goals, models=None) -> list[tuple[str, str]]:
    out = []
    for a in adv or []:
        for s in a.get("sources", []):
            out.append((f"avancée {a.get('id')}", s.get("url")))
        for h in a.get("status_history", []):
            if h.get("source"):
                out.append((f"avancée {a.get('id')} (historique)", h["source"]))
    for g in (goals or {}).get("goals", []):
        for m in g.get("milestones", []):
            if m.get("source"):
                out.append((f"objectif {g.get('id')}", m["source"]))
        if isinstance(g.get("metric"), dict) and g["metric"].get("source"):
            out.append((f"objectif {g.get('id')} (mesure)", g["metric"]["source"]))
    for m in (models or {}).get("models", []) + (models or {}).get("expected", []):
        for s in m.get("sources", []):
            out.append((f"modèle {m.get('id')}", s.get("url")))
    return out


def check_urls_online(pairs: list[tuple[str, str]]) -> None:
    import urllib.request
    import urllib.error
    from concurrent.futures import ThreadPoolExecutor

    uniq = {}
    for where, u in pairs:
        if isinstance(u, str) and u.startswith("https://"):
            uniq.setdefault(u, where)

    def probe(url: str):
        req = urllib.request.Request(url, method="GET", headers={
            "User-Agent": "Mozilla/5.0 (compatible; horizon-link-check/1.0)",
            "Accept": "text/html,application/pdf,*/*;q=0.8",
        })
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return url, resp.status, None
        except urllib.error.HTTPError as e:
            return url, e.code, None
        except Exception as e:  # noqa: BLE001 — on veut tout signaler
            return url, None, str(e)[:80]

    with ThreadPoolExecutor(max_workers=12) as ex:
        for url, code, problem in ex.map(probe, uniq):
            where = uniq[url]
            if code in (404, 410):
                err(where, f"URL morte ({code}) : {url}")
            elif code is None:
                warn(where, f"URL injoignable ({problem}) : {url}")
            elif code >= 400:
                warn(where, f"URL répond {code} (souvent un blocage anti-robot) : {url}")
    print(f"{len(uniq)} URL vérifiées en ligne.")


def main() -> int:
    ap = argparse.ArgumentParser(description="Valide data/*.json (SPEC.md §8).")
    ap.add_argument("--check-urls", action="store_true", help="vérifie aussi que chaque URL répond")
    ap.add_argument("--today", help="date de référence AAAA-MM-JJ (défaut : aujourd'hui)")
    args = ap.parse_args()
    today = args.today or date.today().isoformat()

    adv_doc = load("advances.json")
    goal_doc = load("goals.json")
    upd_doc = load("updates.json")
    model_doc = load("models.json")

    goal_ids = check_goals(goal_doc, today) if goal_doc is not None else set()
    if unsourced_pending:
        warn("goals.json", f"{len(unsourced_pending)} jalon(s) non atteint(s) sans source (critères futurs ; normal, mais à sourcer si possible)")
    advances = check_advances(adv_doc, goal_ids, today) if adv_doc is not None else []
    adv_ids = {a.get("id") for a in advances if isinstance(a, dict)}
    if goal_doc is not None:
        check_goal_history_links(goal_doc, adv_ids)
    if upd_doc is not None:
        check_updates(upd_doc, adv_ids, goal_ids)
    if model_doc is not None:
        check_models(model_doc, adv_ids, goal_ids, today)
    if args.check_urls and not errors:
        check_urls_online(collect_urls(advances, goal_doc, model_doc))

    if warnings:
        print(f"{len(warnings)} avertissement(s) :")
        for w in warnings:
            print(f"  ! {w}")
    if errors:
        print(f"{len(errors)} erreur(s) :")
        for e in errors:
            print(f"  ✗ {e}")
        return 1
    months = Counter(a["date"][:7] for a in advances if isinstance(a, dict) and isinstance(a.get("date"), str))
    n_models = len((model_doc or {}).get("models", []))
    n_exp = len((model_doc or {}).get("expected", []))
    print(f"OK — {len(advances)} avancées, {len(goal_ids)} objectifs, {n_models} modèles d'IA, {n_exp} sorties attendues, {sum(1 for _ in (upd_doc or {}).get('runs', []))} exécutions au journal.")
    if months:
        print("   par mois : " + ", ".join(f"{m} {n}" for m, n in sorted(months.items())))
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
