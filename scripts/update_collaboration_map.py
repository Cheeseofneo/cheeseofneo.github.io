"""Refresh public Scholar affiliations and resolve institution cities through ROR."""
import json
import re
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "collaboration-map/institutions.json"
SCHOLAR = "https://scholar.google.com/citations"
ALIASES = {
    "HK Polytechnic University": "Hong Kong Polytechnic University",
    "University of Tokyo": "The University of Tokyo",
}


def fetch(url):
    req = Request(url, headers={"User-Agent": "CollaborationMap/1.0 (+https://cheeseofneo.github.io/)"})
    with urlopen(req, timeout=25) as response:
        return response.read()


def profile(uid):
    if not re.fullmatch(r"[\w-]{12}", uid):
        raise ValueError("Invalid Scholar ID")
    time.sleep(3)
    page = BeautifulSoup(fetch(f"{SCHOLAR}?user={uid}&hl=en"), "html.parser")
    if not page.select_one("#gsc_prf_in"):
        raise ValueError("Scholar profile unavailable")
    return page


def scholar_id(url):
    return parse_qs(urlsplit(url).query)["user"][0]


def locate(affiliation):
    query = urlencode({"affiliation": ALIASES.get(affiliation, affiliation)})
    result = json.loads(fetch("https://api.ror.org/v2/organizations?" + query))
    matches = [i["organization"] for i in result["items"] if i.get("chosen")]
    if len(matches) != 1 or len(matches[0]["locations"]) != 1:
        raise ValueError(f"Ambiguous institution: {affiliation}")
    org = matches[0]
    city = org["locations"][0]["geonames_details"]
    name = next(n["value"] for n in org["names"] if "ror_display" in n["types"])
    return dict(institution=name, ror=org["id"], city=city["name"],
                lat=city["lat"], lng=city["lng"])


def main():
    site = json.loads((ROOT / "data/site.json").read_text())
    owner = scholar_id(next(a["url"] for a in site["profile"]["links"] if a["label"] == "Google Scholar"))
    people = json.loads((ROOT / "data/collaborators.json").read_text())
    authors = {name.strip().rstrip("*") for paper in site["publications"]
               for name in BeautifulSoup(paper["authors"], "html.parser").get_text().split(",")}
    about = BeautifulSoup(" ".join(site["about"]), "html.parser")
    for link in about.select('a[href*="scholar.google.com/citations"]'):
        name = link.get_text(strip=True)
        if name in authors and "user=" in link["href"]:
            people.setdefault(scholar_id(link["href"]), name)
    previous = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    known = set(people)
    for uid, row in previous.items():
        if row.get("discovered"):
            people.setdefault(uid, row["name"])
    errors = []
    try:
        home = profile(owner)
        for link in home.select('.gsc_rsb_aa a[href*="user="]'):
            name = link.get_text(" ", strip=True)
            if name:
                people.setdefault(scholar_id(link["href"]), name)
    except (OSError, ValueError, KeyError) as err:
        errors.append(f"Co-author list unavailable: {err}")
    people.pop(owner, None)
    records = {uid: row for uid, row in previous.items() if uid in people}
    cache = {row["affiliation"]: row["location"] for row in records.values()}
    for uid, name in sorted(people.items()):
        try:
            page = profile(uid)
            display = page.select_one("#gsc_prf_in").get_text(" ", strip=True)
            if name.casefold() not in display.casefold():
                raise ValueError(f"Unexpected profile name {display}")
            node = page.select_one(".gsc_prf_ila") or page.select_one(".gsc_prf_il")
            if not node or not node.get_text(strip=True):
                raise ValueError("No public affiliation")
            affiliation = node.get_text(" ", strip=True)
            if affiliation not in cache:
                cache[affiliation] = locate(affiliation)
            records[uid] = dict(name=name, affiliation=affiliation, location=cache[affiliation])
            if uid not in known:
                records[uid]["discovered"] = True
            print(name, affiliation, cache[affiliation]["city"])
        except (OSError, ValueError, KeyError, StopIteration) as err:
            errors.append(f"{name}: {err}")
    if records:
        OUTPUT.write_text(json.dumps(records, ensure_ascii=False, indent=2, sort_keys=True) + "\n")
    if errors or not records:
        raise SystemExit("\n".join(errors) or "No verified institutions")


if __name__ == "__main__":
    main()
