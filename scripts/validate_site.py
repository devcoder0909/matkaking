#!/usr/bin/env python3
"""Zero-dependency static site validator for Track A compliance, SEO gates, and budgets."""

from __future__ import annotations

import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
PLACEHOLDER_ORIGIN = "https://archive.example.org"
MAX_TITLE_CHARS = 60
MIN_DESC_CHARS = 120
MAX_DESC_CHARS = 158
MAX_HTML_BYTES = 25_000
MAX_CSS_BYTES = 12_000

BANNED_PATTERNS = [
    r"\bdpbossss\b",
    r"\bfix\s+ank\b",
    r"\bguessing\s+forum\b",
    r"\blive\s+matka\s+result\b",
    r"\bplay\s+satta\b",
    r"\bsattamatkaresult\.online\b",
]


class PageInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_title = False
        self.title_parts: list[str] = []
        self.meta_desc: str | None = None
        self.meta_robots: str | None = None
        self.canonical: str | None = None
        self.h1_count = 0
        self.headings: list[int] = []
        self.links: list[str] = []
        self.jsonld_blocks: list[str] = []
        self.in_jsonld = False
        self.current_jsonld: list[str] = []
        self.imgs: list[dict[str, str | None]] = []
        self.external_scripts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        if tag == "title":
            self.in_title = True
        elif tag == "meta":
            name = (attr_map.get("name") or "").lower()
            if name == "description":
                self.meta_desc = attr_map.get("content") or ""
            elif name == "robots":
                self.meta_robots = attr_map.get("content") or ""
        elif tag == "link":
            rel = (attr_map.get("rel") or "").lower().split()
            if "canonical" in rel:
                self.canonical = attr_map.get("href")
        elif tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            level = int(tag[1])
            self.headings.append(level)
            if level == 1:
                self.h1_count += 1
        elif tag == "a" and attr_map.get("href"):
            self.links.append(attr_map["href"] or "")
        elif tag == "script":
            if (attr_map.get("type") or "").lower() == "application/ld+json":
                self.in_jsonld = True
                self.current_jsonld = []
            elif attr_map.get("src"):
                self.external_scripts.append(attr_map["src"] or "")
        elif tag == "img":
            self.imgs.append(
                {
                    "src": attr_map.get("src"),
                    "alt": attr_map.get("alt"),
                    "width": attr_map.get("width"),
                    "height": attr_map.get("height"),
                }
            )

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False
        elif tag == "script" and self.in_jsonld:
            self.in_jsonld = False
            self.jsonld_blocks.append("".join(self.current_jsonld).strip())

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)
        if self.in_jsonld:
            self.current_jsonld.append(data)


def expected_url(html_path: Path) -> str:
    rel = html_path.relative_to(PUBLIC).as_posix()
    if rel == "index.html":
        return f"{PLACEHOLDER_ORIGIN}/"
    if rel.endswith("/index.html"):
        return f"{PLACEHOLDER_ORIGIN}/{rel[:-len('index.html')]}"
    return f"{PLACEHOLDER_ORIGIN}/{rel}"


def resolve_internal_target(href: str) -> Path | None:
    if href.startswith(("http://", "https://", "mailto:", "tel:", "#")):
        return None
    clean = href.split("#", 1)[0].split("?", 1)[0]
    if not clean or clean == "/":
        return PUBLIC / "index.html"
    rel = clean.lstrip("/")
    candidate = PUBLIC / rel
    if candidate.is_file():
        return candidate
    if (candidate / "index.html").is_file():
        return candidate / "index.html"
    return candidate


def validate() -> list[str]:
    errors: list[str] = []
    html_files = sorted(PUBLIC.rglob("*.html"))
    if not html_files:
        return ["No HTML files found under public/"]

    sitemap_locs: set[str] = set()
    sitemap_path = PUBLIC / "sitemap.xml"
    if not sitemap_path.is_file():
        errors.append("Missing public/sitemap.xml")
    else:
        try:
            tree = ET.parse(sitemap_path)
            ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            for loc in tree.findall(".//sm:url/sm:loc", ns):
                if loc.text:
                    sitemap_locs.add(loc.text.strip())
        except ET.ParseError as exc:
            errors.append(f"Invalid XML in sitemap.xml: {exc}")

    css_path = PUBLIC / "assets" / "styles.css"
    if not css_path.is_file():
        errors.append("Missing public/assets/styles.css")
    elif css_path.stat().st_size > MAX_CSS_BYTES:
        errors.append(f"styles.css exceeds {MAX_CSS_BYTES} bytes ({css_path.stat().st_size} B)")

    for required in ["_headers", "robots.txt", "404.html"]:
        if not (PUBLIC / required).is_file():
            errors.append(f"Missing public/{required}")

    headers_path = PUBLIC / "_headers"
    if headers_path.is_file():
        hdr_text = headers_path.read_text(encoding="utf-8")
        for expected_block in [
            "https://:version.:subdomain.workers.dev/*",
            "https://:project.pages.dev/*",
            "/*",
            "/assets/*",
        ]:
            if expected_block not in hdr_text.splitlines():
                errors.append(f"_headers missing exact path rule line: {expected_block!r}")

    indexable_urls: set[str] = set()
    for html_file in html_files:
        raw = html_file.read_text(encoding="utf-8")
        size = len(raw.encode("utf-8"))
        rel = html_file.relative_to(PUBLIC).as_posix()
        is_404 = rel == "404.html"

        if size > MAX_HTML_BYTES:
            errors.append(f"{rel}: HTML size {size} B exceeds budget {MAX_HTML_BYTES} B")

        for pattern in BANNED_PATTERNS:
            if re.search(pattern, raw, flags=re.IGNORECASE):
                errors.append(f"{rel}: matched banned/ungated pattern `{pattern}`")

        parser = PageInspector()
        parser.feed(raw)
        title = "".join(parser.title_parts).strip()

        if not (1 <= len(title) <= MAX_TITLE_CHARS):
            errors.append(f"{rel}: title length {len(title)} outside 1..{MAX_TITLE_CHARS}: {title!r}")

        desc = parser.meta_desc or ""
        if not (MIN_DESC_CHARS <= len(desc) <= MAX_DESC_CHARS):
            errors.append(
                f"{rel}: meta description length {len(desc)} outside {MIN_DESC_CHARS}..{MAX_DESC_CHARS}"
            )

        if parser.h1_count != 1:
            errors.append(f"{rel}: expected exactly 1 <h1>, found {parser.h1_count}")

        for prev, curr in zip(parser.headings, parser.headings[1:]):
            if curr - prev > 1:
                errors.append(f"{rel}: heading level skipped from h{prev} to h{curr}")

        if parser.external_scripts:
            errors.append(f"{rel}: unexpected external scripts {parser.external_scripts}")

        for img in parser.imgs:
            if img["alt"] is None or not img["width"] or not img["height"]:
                errors.append(f"{rel}: image missing alt/width/height: {img}")

        exp_url = expected_url(html_file)
        if is_404:
            if "noindex" not in (parser.meta_robots or "").lower():
                errors.append("404.html must include meta robots noindex")
        else:
            indexable_urls.add(exp_url)
            if parser.canonical != exp_url:
                errors.append(f"{rel}: canonical {parser.canonical!r} != expected {exp_url!r}")
            if not parser.jsonld_blocks:
                errors.append(f"{rel}: missing JSON-LD structured data")
            for idx, block in enumerate(parser.jsonld_blocks):
                try:
                    data = json.loads(block)
                except json.JSONDecodeError as exc:
                    errors.append(f"{rel}: invalid JSON-LD block #{idx + 1}: {exc}")
                    continue
                if "@context" not in data:
                    errors.append(f"{rel}: JSON-LD block #{idx + 1} missing @context")
                if "@type" not in data and "@graph" not in data:
                    errors.append(f"{rel}: JSON-LD block #{idx + 1} missing @type/@graph")

        for href in parser.links:
            target = resolve_internal_target(href)
            if target is not None and not target.exists():
                errors.append(f"{rel}: broken internal link {href!r} -> {target}")

    if sitemap_locs != indexable_urls:
        missing = sorted(indexable_urls - sitemap_locs)
        extra = sorted(sitemap_locs - indexable_urls)
        if missing:
            errors.append(f"sitemap.xml missing indexable URLs: {missing}")
        if extra:
            errors.append(f"sitemap.xml contains unexpected URLs: {extra}")

    return errors


if __name__ == "__main__":
    issues = validate()
    if issues:
        print("VALIDATION FAILED:")
        for issue in issues:
            print(f" - {issue}")
        sys.exit(1)
    print("ALL TRACK A QUALITY, SEO, AND COMPLIANCE CHECKS PASSED.")
