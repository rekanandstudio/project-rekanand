#!/usr/bin/env python3
"""
Rekan& Studio — Deterministic Zero-Dependency Static HTML & Sitemap Generator
Reads index.html + assets/app.1acfa711.js as single source of truth and outputs
14 pre-rendered SEO HTML pages + validated dist/sitemap.xml.
"""
from __future__ import annotations

import datetime
import html as html_lib
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "dist"
SITE_URL = "https://rekanand.id"
TODAY = datetime.date.today().isoformat()


def esc(value: object) -> str:
    return html_lib.escape("" if value is None else str(value), quote=True)


def truncate(text: str, max_len: int = 158) -> str:
    clean = re.sub(r"\s+", " ", str(text or "")).strip()
    if len(clean) <= max_len:
        return clean
    return clean[: max_len - 1].rstrip() + "…"


def parse_js_literal(raw: str):
    out: list[str] = []
    i = 0
    n = len(raw)
    while i < n:
        ch = raw[i]
        if ch in ("'", '"'):
            quote = ch
            i += 1
            buf: list[str] = []
            while i < n:
                c = raw[i]
                if c == "\\" and i + 1 < n:
                    nxt = raw[i + 1]
                    if nxt == "'":
                        buf.append("'")
                    elif nxt == '"':
                        buf.append('\\"')
                    else:
                        buf.append("\\" + nxt)
                    i += 2
                elif c == quote:
                    i += 1
                    break
                else:
                    if c == '"':
                        buf.append('\\"')
                    elif c == "\n":
                        buf.append("\\n")
                    elif c == "\r":
                        buf.append("\\r")
                    elif c == "\t":
                        buf.append("\\t")
                    else:
                        buf.append(c)
                    i += 1
            out.append('"' + "".join(buf) + '"')
        elif ch.isalpha() or ch in ("_", "$"):
            j = i
            while j < n and (raw[j].isalnum() or raw[j] in ("_", "$")):
                j += 1
            ident = raw[i:j]
            k = j
            while k < n and raw[k].isspace():
                k += 1
            if k < n and raw[k] == ":":
                out.append(f'"{ident}"')
            else:
                out.append(ident)
            i = j
        else:
            out.append(ch)
            i += 1
    json_str = re.sub(r",\s*([\]}])", r"\1", "".join(out))
    return json.loads(json_str)


def extract_js_literal(source: str, var_name: str):
    m = re.search(rf"\bvar\s+{re.escape(var_name)}\s*=\s*", source)
    if not m:
        raise RuntimeError(f"Variable {var_name} not found in assets/app.*.js")
    i = m.end()
    n = len(source)
    while i < n and source[i].isspace():
        i += 1
    start = i
    opener = source[i]
    closer = "]" if opener == "[" else "}"
    depth = 0
    in_str = None
    escaped = False
    while i < n:
        ch = source[i]
        if in_str:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_str:
                in_str = None
        else:
            if ch in ("'", '"'):
                in_str = ch
            elif ch == opener:
                depth += 1
            elif ch == closer:
                depth -= 1
                if depth == 0:
                    return parse_js_literal(source[start : i + 1])
        i += 1
    raise RuntimeError(f"Unbalanced literal for {var_name}")


def find_app_js() -> Path:
    matches = sorted((ROOT_DIR / "assets").glob("app.*.js"))
    if not matches:
        raise RuntimeError("No assets/app.*.js found")
    return matches[0]


def img_dims_attrs(media_dims: dict, src: str) -> str:
    key = src.lstrip("/")
    dims = media_dims.get(key)
    if not dims:
        return ""
    return f' width="{dims[0]}" height="{dims[1]}"'


def normalize_root_relative(html_str: str) -> str:
    html_str = re.sub(r'(href|src|poster)="assets/', r'\1="/assets/', html_str)
    html_str = re.sub(r'(href|src|poster)="media/', r'\1="/media/', html_str)
    html_str = html_str.replace('href="favicon.svg"', 'href="/favicon.svg"')
    html_str = html_str.replace('href="apple-touch-icon.png"', 'href="/apple-touch-icon.png"')
    html_str = html_str.replace('href="#home"', 'href="/"')
    html_str = html_str.replace('href="#karya"', 'href="/works/"')
    html_str = html_str.replace('href="#layanan"', 'href="/services/"')
    html_str = html_str.replace('href="#tentang"', 'href="/about/"')
    html_str = html_str.replace('href="#kontak"', 'href="/contact/"')
    return html_str


def render_client_track(client_logos: list, media_dims: dict) -> str:
    parts = []
    for idx, c in enumerate(client_logos):
        src = "/" + c["src"].lstrip("/")
        parts.append(
            f'<div class="client-slot">'
            f'<span class="client-slot-num" aria-hidden="true">0{idx + 1}</span>'
            f'<div class="client-logo-box">'
            f'<img src="{esc(src)}"{img_dims_attrs(media_dims, c["src"])} alt="{esc(c["name"])}" loading="lazy" decoding="async">'
            f"</div></div>"
        )
    return "".join(parts)


def render_projects_grid(projects: list, media_dims: dict) -> str:
    total = f"{len(projects):02d}"
    parts = []
    for idx, p in enumerate(projects):
        cover = "/" + p["cover"].lstrip("/")
        href = f'/works/{p["id"]}/'
        parts.append(
            f'<article class="project-card {esc(p.get("span", ""))} reveal-item reveal-d-{idx % 3}">'
            f'<a class="project-card-link" href="{esc(href)}" data-action="open-project" data-project-id="{esc(p["id"])}" aria-label="Buka proyek {esc(p["title_id"])}">'
            f'<div class="ph-img">'
            f'<img class="ph-uploaded-media" src="{esc(cover)}"{img_dims_attrs(media_dims, p["cover"])} alt="{esc(p["title_id"])}" loading="lazy" decoding="async">'
            f'<div class="ph-card-vignette"></div>'
            f'<div class="ph-cursor-glow" aria-hidden="true"></div>'
            f'<div class="ph-badge-top">'
            f'<span class="ph-chip">{idx + 1:02d} / {total}</span>'
            f'<span class="ph-chip">{esc(p["location_id"])}</span>'
            f"</div></div>"
            f'<div class="project-meta-row"><div>'
            f'<div class="mono">{esc(p["tags_id"])}</div>'
            f'<h3 class="project-title">{esc(p["title_id"])}</h3>'
            f'<div class="project-client">{esc(p["client_id"])}</div>'
            f"</div>"
            f'<span class="project-arrow" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M7 17L17 7M7 7h10v10"/></svg></span>'
            f"</div></a></article>"
        )
    return "".join(parts)


def render_archive_ledger(archive: list) -> str:
    parts = []
    for idx, a in enumerate(archive):
        parts.append(
            f'<div class="archive-row reveal-item reveal-d-{min(idx, 4)}">'
            f'<div class="mono">{idx + 1:02d}</div>'
            f'<div class="archive-name">{esc(a["title_id"])}</div>'
            f'<div class="archive-desc">{esc(a["desc_id"])}</div>'
            f"</div>"
        )
    return "".join(parts)


def render_services_rows(services: list) -> str:
    parts = []
    for idx, s in enumerate(services):
        parts.append(
            f'<div class="service-row reveal-item reveal-d-{min(idx, 4)}">'
            f'<div class="mono pt-xs">{esc(s["num"])}</div>'
            f'<div><h3 class="display-md">{esc(s["id"])}</h3>'
            f'<p class="service-desc">{esc(s["desc_id"])}</p></div>'
            f'<span class="service-icon">{s["icon"]}</span>'
            f"</div>"
        )
    return "".join(parts)


def render_faq_list(faqs: list, prefix: str = "faq") -> str:
    parts = []
    for idx, f in enumerate(faqs):
        is_open = idx == 0
        parts.append(
            f'<div class="faq-item{" open" if is_open else ""}">'
            f'<button type="button" id="{prefix}-btn-{idx}" class="faq-btn" data-action="toggle-faq" aria-expanded="{"true" if is_open else "false"}" aria-controls="{prefix}-panel-{idx}">'
            f'<span>{esc(f["q_id"])}</span>'
            f'<span class="faq-icon" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>'
            f"</button>"
            f'<div id="{prefix}-panel-{idx}" class="faq-body" role="region" aria-labelledby="{prefix}-btn-{idx}">{esc(f["a_id"])}</div>'
            f"</div>"
        )
    return "".join(parts)


def render_project_telemetry(p: dict, idx: int, total: int) -> str:
    return (
        f'<span class="mono hero-stagger stagger-0">PROYEK {idx + 1:02d} / {total:02d} · {esc(p["client_id"])}</span>'
        f'<span class="mono hero-stagger stagger-40">{esc(p["location_id"])} · {esc(p["year"])}</span>'
    )


def render_project_hero_content(p: dict) -> str:
    ext_btn = ""
    if p.get("ext") and p["ext"].get("url"):
        ext_btn = (
            f'<div class="stage-actions hero-stagger stagger-180">'
            f'<a href="{esc(p["ext"]["url"])}" target="_blank" rel="noopener noreferrer" class="btn btn-stage-primary">'
            f'<span>{esc(p["ext"]["label_id"])}</span>'
            f'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10"/></svg>'
            f"</a></div>"
        )
    return (
        f'<div class="stage-grid"><div class="stage-copy">'
        f'<div class="mono hero-stagger stagger-60">{esc(p["tags_id"])}</div>'
        f'<h1 class="display-xl hero-stagger stagger-120">{esc(p["title_id"])}</h1>'
        f"{ext_btn}"
        f"</div></div>"
        f'<div class="case-meta-strip hero-stagger stagger-230">'
        f'<div class="case-meta-cell"><div class="mono">KLIEN</div><div class="case-meta-val">{esc(p["client_id"])}</div></div>'
        f'<div class="case-meta-cell"><div class="mono">TAHUN / KATEGORI</div><div class="case-meta-val">{esc(p["year"])}</div></div>'
        f'<div class="case-meta-cell"><div class="mono">DISIPLIN</div><div class="case-meta-val">{esc(p["tags_id"])}</div></div>'
        f'<div class="case-meta-cell"><div class="mono">LOKASI / TEMA</div><div class="case-meta-val">{esc(p["location_id"])}</div></div>'
        f"</div>"
    )


def render_project_body(p: dict, next_p: dict, media_dims: dict) -> str:
    gallery_html = []
    for g_idx, g_src in enumerate(p["gallery"]):
        src = "/" + g_src.lstrip("/")
        gallery_html.append(
            f'<div class="ph-img reveal-item reveal-d-{g_idx}">'
            f'<img class="ph-uploaded-media" src="{esc(src)}"{img_dims_attrs(media_dims, g_src)} alt="{esc(p["title_id"])} — Galeri 0{g_idx + 1}" loading="lazy" decoding="async">'
            f'<div class="ph-card-vignette"></div>'
            f'<div class="ph-badge-top"><span class="ph-chip">GALERI 0{g_idx + 1}</span><span class="ph-chip">4:3</span></div>'
            f"</div>"
        )
    ext_body_btn = ""
    if p.get("ext") and p["ext"].get("url"):
        ext_body_btn = (
            f'<div class="mt-26"><a href="{esc(p["ext"]["url"])}" target="_blank" rel="noopener noreferrer" class="btn btn-accent">'
            f'<span>{esc(p["ext"]["label_id"])}</span>'
            f'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10"/></svg>'
            f"</a></div>"
        )
    deliverables_html = "".join(
        f'<li><span>{esc(d)}</span><span class="mono">0{di + 1}</span></li>'
        for di, d in enumerate(p["deliverables_id"])
    )
    next_cover = "/" + next_p["cover"].lstrip("/")
    return (
        f'<div class="case-editorial-grid reveal-item">'
        f'<div><div class="mono">{"TENTANG FILM" if p.get("isFilm") else "TENTANG PROYEK"}</div>'
        f'<p class="lead mt-16">{esc(p["about_id"])}</p>{ext_body_btn}</div>'
        f'<div><div class="mono">YANG KAMI KERJAKAN</div>'
        f'<ul class="deliverable-list">{deliverables_html}</ul></div>'
        f"</div>"
        f'<div class="case-gallery-3">{"".join(gallery_html)}</div>'
        f'<a class="next-project-banner reveal-item" href="/works/{esc(next_p["id"])}/" data-action="open-project" data-project-id="{esc(next_p["id"])}">'
        f'<div class="next-project-bg"><img class="ph-uploaded-media" src="{esc(next_cover)}"{img_dims_attrs(media_dims, next_p["cover"])} alt="{esc(next_p["title_id"])}" loading="lazy" decoding="async"></div>'
        f'<div class="next-project-scrim"></div>'
        f'<div class="next-project-fg"><div>'
        f'<div class="mono">PROYEK BERIKUTNYA</div>'
        f'<div class="display-lg mt-sm">{esc(next_p["title_id"])}</div>'
        f'<div class="mono mt-sm">{esc(next_p["client_id"])} · {esc(next_p["tags_id"])}</div>'
        f"</div>"
        f'<span class="btn btn-stage-glass next-project-arrow-btn" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M7 17L17 7M7 7h10v10"/></svg></span>'
        f"</div></a>"
    )


def build_works_view_html(projects: list, archive: list, media_dims: dict) -> str:
    return (
        '      <!-- VIEW 4: STANDALONE WORKS PAGE -->\n'
        '      <div id="view-works" class="view active" data-static-view="works">\n'
        '        <section class="section-std">\n'
        '          <div class="container">\n'
        '            <div class="section-head reveal-item">\n'
        '              <div>\n'
        '                <div class="mono" data-i18n="projects_eyebrow">LATEST PROJECT</div>\n'
        '                <h1 class="display-lg mt-sm" data-i18n="projects_heading">KARYA PILIHAN</h1>\n'
        '              </div>\n'
        '              <p class="lead max-w-38ch" data-i18n="projects_sub">Klik satu project, intip cerita di baliknya.</p>\n'
        '            </div>\n'
        f'            <div class="projects-grid" data-static-grid="projects">{render_projects_grid(projects, media_dims)}</div>\n'
        '          </div>\n'
        '        </section>\n'
        '        <section class="section-tight no-border-b">\n'
        '          <div class="container">\n'
        '            <div class="reveal-item archive-head">\n'
        '              <div class="mono" data-i18n="archive_eyebrow">MASIH ADA LAGI</div>\n'
        '              <div class="mono" data-i18n="archive_count">10 ARSIP KARYA</div>\n'
        '            </div>\n'
        f'            <div class="archive-ledger" data-static-grid="archive">{render_archive_ledger(archive)}</div>\n'
        '          </div>\n'
        '        </section>\n'
        '      </div>\n'
    )


def build_services_view_html(services: list, faqs: list) -> str:
    return (
        '      <!-- VIEW 5: STANDALONE SERVICES PAGE -->\n'
        '      <div id="view-services" class="view active" data-static-view="services">\n'
        '        <section class="section-std">\n'
        '          <div class="container services-split">\n'
        '            <div class="reveal-item">\n'
        '              <div class="mono" data-i18n="services_eyebrow">LAYANAN</div>\n'
        '              <h1 class="display-lg mt-md" data-i18n="services_heading">YANG BISA KAMI BIKIN</h1>\n'
        '              <p class="lead mt-16" data-i18n="services_lead">Lima keahlian visual di bawah satu atap studio di Pontianak—dirancang satu meja bersama timmu.</p>\n'
        '              <div class="mt-28">\n'
        '                <a href="/works/" class="btn btn-outline">\n'
        '                  <span data-i18n="hero_cta_1">Intip karya</span>\n'
        '                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"></path></svg>\n'
        '                </a>\n'
        '              </div>\n'
        '            </div>\n'
        f'            <div class="service-rows" data-static-grid="services">{render_services_rows(services)}</div>\n'
        '          </div>\n'
        '        </section>\n'
        '        <section class="section-std no-border-b">\n'
        '          <div class="container faq-split">\n'
        '            <div class="reveal-item">\n'
        '              <div class="mono" data-i18n="faq_eyebrow">SERING DITANYA</div>\n'
        '              <h2 class="display-lg mt-md" data-i18n="faq_heading">FAQ</h2>\n'
        '            </div>\n'
        f'            <div class="faq-list reveal-item" data-static-grid="faq">{render_faq_list(faqs, prefix="srv-faq")}</div>\n'
        '          </div>\n'
        '        </section>\n'
        '      </div>\n'
    )


def build_contact_view_html() -> str:
    return (
        '      <!-- VIEW 6: STANDALONE CONTACT PAGE -->\n'
        '      <div id="view-contact" class="view active" data-static-view="contact">\n'
        '        <section class="section-std no-border-b">\n'
        '          <div class="container reveal-item">\n'
        '            <div class="mono" data-i18n="contact_eyebrow">KONTAK</div>\n'
        '            <h1 class="display-lg mt-md max-w-22ch" data-i18n="contact_heading">Punya ide? KITA MASAK BARENG.</h1>\n'
        '            <div class="contact-grid">\n'
        '              <div class="contact-box">\n'
        '                <div class="mono" data-i18n="contact_wa_label">WHATSAPP</div>\n'
        '                <div class="contact-value">\n'
        '                  <a class="contact-link" href="https://wa.me/6285174262619" target="_blank" rel="noopener noreferrer">+62 851 742 626 19</a>\n'
        '                </div>\n'
        '              </div>\n'
        '              <div class="contact-box">\n'
        '                <div class="mono" data-i18n="contact_email_label">EMAIL</div>\n'
        '                <div class="contact-value">\n'
        '                  <a class="contact-link" href="mailto:alfhian@globalcentury.org">alfhian@globalcentury.org</a>\n'
        '                </div>\n'
        '              </div>\n'
        '              <div class="contact-box">\n'
        '                <div class="mono" data-i18n="contact_ig_label">INSTAGRAM</div>\n'
        '                <div class="contact-value">\n'
        '                  <a class="contact-link" href="https://instagram.com/rekanand.studio" target="_blank" rel="noopener noreferrer">@rekanand.studio</a>\n'
        '                </div>\n'
        '              </div>\n'
        '              <div class="contact-box">\n'
        '                <div class="mono" data-i18n="contact_addr_label">ALAMAT</div>\n'
        '                <div class="contact-value">\n'
        '                  <a class="contact-link" href="https://maps.app.goo.gl/bqasHhpp9rBvvQv5A" target="_blank" rel="noopener noreferrer" data-i18n="contact_addr_val">Jl. Parit Haji Husin II, Komplek Paris Royal Residence, No. A9, Pontianak Tenggara 78124</a>\n'
        '                </div>\n'
        '              </div>\n'
        '            </div>\n'
        '            <a href="https://wa.me/6285174262619" target="_blank" rel="noopener noreferrer" class="btn btn-accent">\n'
        '              <span data-i18n="contact_cta">Chat via WhatsApp</span>\n'
        '              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M7 7h10v10"></path></svg>\n'
        '            </a>\n'
        '            <div class="office-map-card">\n'
        '              <div class="office-map-bar">\n'
        '                <span class="mono">REKAN&amp; STUDIO · 0°04\'49.5&quot;S 109°20\'53.8&quot;E</span>\n'
        '                <a class="contact-link" href="https://maps.app.goo.gl/bqasHhpp9rBvvQv5A" target="_blank" rel="noopener noreferrer" data-i18n="office_maps">Buka di Google Maps</a>\n'
        '              </div>\n'
        '              <div class="office-map-embed">\n'
        '                <iframe\n'
        '                  title="Peta Lokasi Rekan&amp; Studio — Pontianak Tenggara"\n'
        '                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3989.814!2d109.3482787!3d-0.0804148!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e1d5b0a744a2371%3A0x10c3c83bef238d26!2sRekan%26%20Studio!5e0!3m2!1sid!2sid!4v1700000000000!5m2!1sid!2sid"\n'
        '                  loading="lazy"\n'
        '                  referrerpolicy="no-referrer-when-downgrade"\n'
        '                  allowfullscreen></iframe>\n'
        '              </div>\n'
        '            </div>\n'
        '          </div>\n'
        '        </section>\n'
        '      </div>\n'
    )


def build_breadcrumb_ld(items: list[tuple[str, str]]) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": idx + 1, "name": name, "item": url}
            for idx, (name, url) in enumerate(items)
        ],
    }


def build_faq_ld(faqs: list) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": f["q_id"],
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": f["a_id"],
                },
            }
            for f in faqs
        ],
    }


def build_offer_catalog_ld(services: list) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "OfferCatalog",
        "name": "Layanan Kreatif Rekan& Studio",
        "itemListElement": [
            {
                "@type": "Offer",
                "itemOffered": {
                    "@type": "Service",
                    "name": s["id"],
                    "description": s["desc_id"],
                    "areaServed": ["Pontianak", "Kalimantan Barat", "Indonesia"],
                    "provider": {
                        "@type": "LocalBusiness",
                        "name": "Rekan& Studio",
                        "url": f"{SITE_URL}/",
                    },
                },
            }
            for s in services
        ],
    }


def build_works_collection_ld(projects: list) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Portofolio Karya — Rekan& Studio",
        "url": f"{SITE_URL}/works/",
        "mainEntity": {
            "@type": "ItemList",
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": idx + 1,
                    "name": p["title_id"],
                    "url": f'{SITE_URL}/works/{p["id"]}/',
                }
                for idx, p in enumerate(projects)
            ],
        },
    }


def apply_seo_head(
    html_str: str,
    *,
    title: str,
    description: str,
    canonical: str,
    og_image: str,
    og_dims: tuple[int, int] | None = None,
    extra_jsonld: list[dict] | None = None,
) -> str:
    out = re.sub(r"<title>[\s\S]*?</title>", f"<title>{esc(title)}</title>", html_str, count=1)
    out = re.sub(
        r'<meta name="description" content="[^"]*">',
        f'<meta name="description" content="{esc(description)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<link rel="canonical" href="[^"]*">',
        f'<link rel="canonical" href="{esc(canonical)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<meta property="og:title" content="[^"]*">',
        f'<meta property="og:title" content="{esc(title)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<meta property="og:description" content="[^"]*">',
        f'<meta property="og:description" content="{esc(description)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<meta property="og:url" content="[^"]*">',
        f'<meta property="og:url" content="{esc(canonical)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<meta property="og:image" content="[^"]*">',
        f'<meta property="og:image" content="{esc(og_image)}">',
        out,
        count=1,
    )
    if og_dims:
        out = re.sub(
            r'<meta property="og:image:width" content="[^"]*">',
            f'<meta property="og:image:width" content="{og_dims[0]}">',
            out,
            count=1,
        )
        out = re.sub(
            r'<meta property="og:image:height" content="[^"]*">',
            f'<meta property="og:image:height" content="{og_dims[1]}">',
            out,
            count=1,
        )
    out = re.sub(
        r'<meta name="twitter:title" content="[^"]*">',
        f'<meta name="twitter:title" content="{esc(title)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<meta name="twitter:description" content="[^"]*">',
        f'<meta name="twitter:description" content="{esc(description)}">',
        out,
        count=1,
    )
    out = re.sub(
        r'<meta name="twitter:image" content="[^"]*">',
        f'<meta name="twitter:image" content="{esc(og_image)}">',
        out,
        count=1,
    )

    if extra_jsonld:
        blocks = []
        for obj in extra_jsonld:
            payload = json.dumps(obj, ensure_ascii=False, indent=2)
            blocks.append(f'  <script type="application/ld+json">\n{payload}\n  </script>')
        out = out.replace("</head>", "\n".join(blocks) + "\n</head>", 1)
    return out


def demote_home_h1(html_str: str) -> str:
    return re.sub(
        r'<h1 class="display-xl hero-stagger stagger-80" id="heroTitleHeading">([\s\S]*?)</h1>',
        r'<div class="display-xl hero-stagger stagger-80" id="heroTitleHeading">\1</div>',
        html_str,
        count=1,
    )


def demote_about_h1(html_str: str) -> str:
    return re.sub(
        r'<h1 class="display-xl hero-stagger stagger-70" data-i18n="about_title">([\s\S]*?)</h1>',
        r'<div class="display-xl hero-stagger stagger-70" data-i18n="about_title">\1</div>',
        html_str,
        count=1,
    )


def set_active_view(html_str: str, active_view: str, extra_view_html: str = "") -> str:
    out = html_str
    for name in ("home", "project", "about"):
        is_active = name == active_view
        replacement = f'<div id="view-{name}" class="view{" active" if is_active else ""}"{"" if is_active else " hidden"}>'
        out = re.sub(
            rf'<div id="view-{name}" class="view(?: active)?"(?: hidden)?>',
            replacement,
            out,
            count=1,
        )
    if extra_view_html:
        out = out.replace("    </main>", f"{extra_view_html}    </main>", 1)

    # Ensure strictly ONE <h1> in the entire HTML document
    if active_view != "home":
        out = demote_home_h1(out)
    if active_view != "about":
        out = demote_about_h1(out)

    # Non-home pages without full-bleed hero stage should not start with navbar.over-hero
    if active_view in ("works", "services", "contact"):
        out = out.replace('<header class="navbar over-hero" id="siteNavbar">', '<header class="navbar" id="siteNavbar">', 1)
    if active_view != "home":
        out = out.replace("<body>", '<body class="subview-active">', 1)
    return out


def write_route(route_path: str, content: str) -> None:
    if route_path == "/":
        target_dir = DIST_DIR
    else:
        target_dir = DIST_DIR / route_path.strip("/")
    target_dir.mkdir(parents=True, exist_ok=True)
    (target_dir / "index.html").write_text(content, encoding="utf-8")


def main() -> int:
    app_js_path = find_app_js()
    js_source = app_js_path.read_text(encoding="utf-8")
    base_raw = (ROOT_DIR / "index.html").read_text(encoding="utf-8")

    media_dims = extract_js_literal(js_source, "MEDIA_DIMS")
    client_logos = extract_js_literal(js_source, "CLIENT_LOGOS")
    projects = extract_js_literal(js_source, "PROJECTS")
    archive = extract_js_literal(js_source, "ARCHIVE")
    services = extract_js_literal(js_source, "SERVICES")
    faqs = extract_js_literal(js_source, "FAQS")

    # Pre-render all JS-populated sections into the base HTML template
    client_html = render_client_track(client_logos, media_dims)
    base_html = normalize_root_relative(base_raw)
    base_html = base_html.replace('<div class="marquee-track" id="clientTrackA"></div>', f'<div class="marquee-track" id="clientTrackA">{client_html}</div>', 1)
    base_html = base_html.replace('<div class="marquee-track" id="clientTrackB" aria-hidden="true"></div>', f'<div class="marquee-track" id="clientTrackB" aria-hidden="true">{client_html}</div>', 1)
    base_html = base_html.replace('<div class="projects-grid" id="projectsGrid"></div>', f'<div class="projects-grid" id="projectsGrid">{render_projects_grid(projects, media_dims)}</div>', 1)
    base_html = base_html.replace('<div class="archive-ledger" id="archiveLedger"></div>', f'<div class="archive-ledger" id="archiveLedger">{render_archive_ledger(archive)}</div>', 1)
    base_html = base_html.replace('<div class="service-rows" id="servicesRows"></div>', f'<div class="service-rows" id="servicesRows">{render_services_rows(services)}</div>', 1)
    base_html = base_html.replace('<div class="faq-list reveal-item" id="faqList"></div>', f'<div class="faq-list reveal-item" id="faqList">{render_faq_list(faqs)}</div>', 1)

    routes_meta: list[dict[str, str]] = []

    # 1. Homepage (/)
    home_html = apply_seo_head(
        set_active_view(base_html, "home"),
        title="Rekan& Studio — Creative Agency Pontianak & Kalimantan Barat",
        description="Rekan& Studio adalah creative agency di Pontianak, Kalimantan Barat untuk desain grafis, ilustrasi, videografi, animasi 2D & 3D, serta fotografi.",
        canonical=f"{SITE_URL}/",
        og_image=f"{SITE_URL}/media/hero_poster.v2.webp",
        og_dims=tuple(media_dims.get("media/hero_poster.v2.webp", [1280, 720])),
        extra_jsonld=[
            {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "Rekan& Studio",
                "url": f"{SITE_URL}/",
                "inLanguage": "id-ID",
            },
            build_faq_ld(faqs),
        ],
    )
    write_route("/", home_html)
    routes_meta.append({"loc": f"{SITE_URL}/", "changefreq": "monthly", "priority": "1.0"})

    # 2. About (/about/)
    about_html = apply_seo_head(
        set_active_view(base_html, "about"),
        title="Tentang Kami — Rekan& Studio | Creative Agency Pontianak",
        description="Kenali Rekan& Studio, creative agency di Pontianak, Kalimantan Barat sejak 2023 yang dipimpin Alfhian Nurhakim untuk kolaborasi visual lintas disiplin.",
        canonical=f"{SITE_URL}/about/",
        og_image=f"{SITE_URL}/media/director_portrait.v2.webp",
        og_dims=tuple(media_dims.get("media/director_portrait.v2.webp", [718, 964])),
        extra_jsonld=[
            build_breadcrumb_ld([("Beranda", f"{SITE_URL}/"), ("Tentang Kami", f"{SITE_URL}/about/")])
        ],
    )
    write_route("/about/", about_html)
    routes_meta.append({"loc": f"{SITE_URL}/about/", "changefreq": "monthly", "priority": "0.8"})

    # 3. Services (/services/) — Dedicated #view-services
    services_html = apply_seo_head(
        set_active_view(base_html, "services", build_services_view_html(services, faqs)),
        title="Layanan Kreatif — Rekan& Studio | Creative Agency Pontianak",
        description="Lima layanan creative agency Rekan& Studio di Pontianak, Kalimantan Barat: Desain Grafis, Ilustrasi, Videografi, Animasi 2D & 3D, dan Fotografi.",
        canonical=f"{SITE_URL}/services/",
        og_image=f"{SITE_URL}/media/hero_poster.v2.webp",
        og_dims=tuple(media_dims.get("media/hero_poster.v2.webp", [1280, 720])),
        extra_jsonld=[
            build_breadcrumb_ld([("Beranda", f"{SITE_URL}/"), ("Layanan", f"{SITE_URL}/services/")]),
            build_offer_catalog_ld(services),
            build_faq_ld(faqs),
        ],
    )
    write_route("/services/", services_html)
    routes_meta.append({"loc": f"{SITE_URL}/services/", "changefreq": "monthly", "priority": "0.8"})

    # 4. Works (/works/) — Dedicated #view-works
    works_html = apply_seo_head(
        set_active_view(base_html, "works", build_works_view_html(projects, archive, media_dims)),
        title="Portofolio Karya — Rekan& Studio | Creative Agency Pontianak",
        description="Portofolio creative agency Pontianak Rekan& Studio bersama Bank Kalbar, Bank Papua, Pertamina Patra Niaga, Four Points Pontianak, dan produksi film.",
        canonical=f"{SITE_URL}/works/",
        og_image=f"{SITE_URL}/media/proj_simpeda-xxxv.v2.webp",
        og_dims=tuple(media_dims.get("media/proj_simpeda-xxxv.v2.webp", [1280, 719])),
        extra_jsonld=[
            build_breadcrumb_ld([("Beranda", f"{SITE_URL}/"), ("Karya", f"{SITE_URL}/works/")]),
            build_works_collection_ld(projects),
        ],
    )
    write_route("/works/", works_html)
    routes_meta.append({"loc": f"{SITE_URL}/works/", "changefreq": "monthly", "priority": "0.9"})

    # 5. Project Detail Pages (/works/<id>/)
    total_projects = len(projects)
    for idx, p in enumerate(projects):
        next_p = projects[(idx + 1) % total_projects]
        route = f'/works/{p["id"]}/'
        cover_root = "/" + p["cover"].lstrip("/")

        proj_html = set_active_view(base_html, "project")
        proj_html = proj_html.replace(
            '<div class="stage-media-canvas" id="projectHeroCanvas" aria-hidden="true"></div>',
            f'<div class="stage-media-canvas" id="projectHeroCanvas" aria-hidden="true">'
            f'<img class="ph-uploaded-media" src="{esc(cover_root)}"{img_dims_attrs(media_dims, p["cover"])} alt="{esc(p["title_id"])}" fetchpriority="high" decoding="async">'
            f"</div>",
            1,
        )
        proj_html = proj_html.replace(
            '<div class="stage-telemetry" id="projectHeroTelemetry"></div>',
            f'<div class="stage-telemetry" id="projectHeroTelemetry">{render_project_telemetry(p, idx, total_projects)}</div>',
            1,
        )
        proj_html = proj_html.replace(
            '<div class="container stage-bottom w-full" id="projectHeroContent"></div>',
            f'<div class="container stage-bottom w-full" id="projectHeroContent">{render_project_hero_content(p)}</div>',
            1,
        )
        proj_html = proj_html.replace(
            '<div class="container" id="projectBodyContent"></div>',
            f'<div class="container" id="projectBodyContent">{render_project_body(p, next_p, media_dims)}</div>',
            1,
        )

        proj_html = apply_seo_head(
            proj_html,
            title=f'{p["title_id"]} — Rekan& Studio',
            description=truncate(p["about_id"]),
            canonical=f"{SITE_URL}{route}",
            og_image=f'{SITE_URL}/{p["cover"].lstrip("/")}',
            og_dims=tuple(media_dims.get(p["cover"].lstrip("/"), [1280, 720])),
            extra_jsonld=[
                build_breadcrumb_ld([
                    ("Beranda", f"{SITE_URL}/"),
                    ("Karya", f"{SITE_URL}/works/"),
                    (p["title_id"], f"{SITE_URL}{route}"),
                ]),
                {
                    "@context": "https://schema.org",
                    "@type": "CreativeWork",
                    "name": p["title_id"],
                    "description": p["about_id"],
                    "url": f"{SITE_URL}{route}",
                    "image": f'{SITE_URL}/{p["cover"].lstrip("/")}',
                    "dateCreated": p["year"],
                    "genre": p["tags_id"],
                    "contentLocation": {"@type": "Place", "name": p["location_id"]},
                    "creator": {"@type": "Organization", "name": "Rekan& Studio", "url": f"{SITE_URL}/"},
                },
            ],
        )
        write_route(route, proj_html)
        routes_meta.append({"loc": f"{SITE_URL}{route}", "changefreq": "monthly", "priority": "0.8"})

    # 6. Contact (/contact/) — Dedicated #view-contact
    contact_html = apply_seo_head(
        set_active_view(base_html, "contact", build_contact_view_html()),
        title="Kontak & Lokasi — Rekan& Studio | Creative Agency Pontianak",
        description="Hubungi Rekan& Studio, creative agency di Pontianak Tenggara, Kalimantan Barat melalui WhatsApp, email, atau kunjungi studio untuk proyek kreatif Anda.",
        canonical=f"{SITE_URL}/contact/",
        og_image=f"{SITE_URL}/media/hero_poster.v2.webp",
        og_dims=tuple(media_dims.get("media/hero_poster.v2.webp", [1280, 720])),
        extra_jsonld=[
            build_breadcrumb_ld([("Beranda", f"{SITE_URL}/"), ("Kontak", f"{SITE_URL}/contact/")])
        ],
    )
    write_route("/contact/", contact_html)
    routes_meta.append({"loc": f"{SITE_URL}/contact/", "changefreq": "monthly", "priority": "0.7"})

    # 7. Generate & validate dist/sitemap.xml
    url_entries = []
    seen = set()
    for r in routes_meta:
        loc = r["loc"]
        if "#" in loc or "404" in loc or loc in seen:
            raise RuntimeError(f"Invalid or duplicate sitemap URL: {loc}")
        seen.add(loc)
        url_entries.append(
            f"  <url>\n"
            f"    <loc>{esc(loc)}</loc>\n"
            f"    <lastmod>{TODAY}</lastmod>\n"
            f"    <changefreq>{r['changefreq']}</changefreq>\n"
            f"    <priority>{r['priority']}</priority>\n"
            f"  </url>"
        )

    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(url_entries)
        + "\n</urlset>\n"
    )
    ET.fromstring(sitemap_xml)
    (DIST_DIR / "sitemap.xml").write_text(sitemap_xml, encoding="utf-8")

    print(f"[generate-static] Generated {len(routes_meta)} static routes + validated dist/sitemap.xml")
    return 0


if __name__ == "__main__":
    sys.exit(main())
