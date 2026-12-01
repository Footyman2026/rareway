#!/usr/bin/env python3
"""Build the game's brand assets from chain/brand.json (the single source of truth).

Generates, so a rename is one edit plus two commands:
  chain/js/brand.js            runtime brand values (names, taglines, colours, inline wordmark)
  chain/css/brand.css          @font-face rules and colour variables
  chain/brand/wordmark.svg     logo for dark backgrounds (letters converted to paths)
  chain/brand/wordmark-ink.svg logo for light backgrounds
  chain/brand/mark.svg         the two interlocking links on their own
  chain/icon.svg               favicon
  chain/manifest.webmanifest   install name and icons
  chain/index.html             the <!-- brand:… --> blocks (title, metadata, header logo, footer strap)

Then run `node tools/brand_render.mjs` for og.png and the PNG icons.
The wordmark is drawn from the display font with the letters listed in linkLetters replaced
by two interlocking chain links, so it needs no web font wherever the SVG is used.
"""
import hashlib, html, json, re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen

ROOT = Path(__file__).resolve().parent.parent
CHAIN = ROOT / 'chain'


def load_brand():
    return json.loads((CHAIN / 'brand.json').read_text())


def colour(b, name):
    return b['colours'].get(name, name)


# ── font layout ──────────────────────────────────────────────────────────────

def kerning(font):
    """(left, right) -> x-advance adjustment from GPOS 'kern' pair lookups."""
    if 'GPOS' not in font:
        return lambda l, r: 0
    gpos = font['GPOS'].table
    subtables = []
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag != 'kern':
            continue
        for li in fr.Feature.LookupListIndex:
            lk = gpos.LookupList.Lookup[li]
            for st in lk.SubTable:
                if lk.LookupType == 9:
                    st = st.ExtSubTable
                if getattr(st, 'LookupType', 2) == 2 and hasattr(st, 'Format'):
                    subtables.append(st)

    def kern(l, r):
        for st in subtables:
            cov = st.Coverage.glyphs
            if l not in cov:
                continue
            if st.Format == 1:
                for rec in st.PairSet[cov.index(l)].PairValueRecord:
                    if rec.SecondGlyph == r:
                        return (getattr(rec.Value1, 'XAdvance', 0) or 0) if rec.Value1 else 0
            elif st.Format == 2:
                c1 = st.ClassDef1.classDefs.get(l, 0)
                c2 = st.ClassDef2.classDefs.get(r, 0)
                v = st.Class1Record[c1].Class2Record[c2].Value1
                if v is not None and getattr(v, 'XAdvance', 0):
                    return v.XAdvance
        return 0
    return kern


def contour_bounds(glyphset, name):
    rec = RecordingPen()
    glyphset[name].draw(rec)
    contours, cur = [], []
    for op, args in rec.value:
        cur.append((op, args))
        if op in ('closePath', 'endPath'):
            contours.append(cur)
            cur = []
    out = []
    for c in contours:
        bp = BoundsPen(glyphset)
        for op, args in c:
            getattr(bp, op)(*args)
        if bp.bounds:
            out.append(bp.bounds)
    return sorted(out, key=lambda b: -(b[2] - b[0]) * (b[3] - b[1]))


def stadium(x0, y0, x1, y1):
    """Path for a stadium (pill) outline, y-down coordinates."""
    w, h = x1 - x0, y1 - y0
    r = min(w, h) / 2
    return (f'M{x0 + r:.1f} {y0:.1f}H{x1 - r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x1 - r:.1f} {y1:.1f}'
            f'H{x0 + r:.1f}A{r:.1f} {r:.1f} 0 0 1 {x0 + r:.1f} {y0:.1f}Z')


def link_pair(x0, x1, top, bottom, stroke, ca, cb, uid, gap=0.24):
    """Two interlocking stadium links spanning x0..x1. Each link's end arc passes through
    the other's centre (arc centres one radius apart), B crosses over A at the top and
    under it at the bottom, and masks cut a small gap at each crossing so the
    over-and-under reads at any size and on any background."""
    s, h = stroke, bottom - top
    rc = (h - s) / 2                       # centre-line radius of the end arcs
    ov = rc + s                            # outer overlap that puts the arc centres rc apart
    w = (x1 - x0 + ov) / 2                 # width of each link
    s2, g = s / 2, s * gap
    a = stadium(x0 + s2, top + s2, x0 + w - s2, bottom - s2)
    b = stadium(x1 - w + s2, top + s2, x1 - s2, bottom - s2)
    cy = (top + bottom) / 2
    pad = s * 2
    box = f'x="{x0 - pad:.1f}" y="{top - pad:.1f}" width="{x1 - x0 + 2 * pad:.1f}" height="{h + 2 * pad:.1f}"'
    upper = f'<rect x="{x0 - pad:.1f}" y="{top - pad:.1f}" width="{x1 - x0 + 2 * pad:.1f}" height="{cy - top + pad:.1f}"/>'
    lower = f'<rect x="{x0 - pad:.1f}" y="{cy:.1f}" width="{x1 - x0 + 2 * pad:.1f}" height="{bottom - cy + pad:.1f}"/>'
    cut = lambda d: f'<path d="{d}" fill="none" stroke="#000" stroke-width="{s + 2 * g:.1f}"/>'
    defs = (f'<clipPath id="{uid}-u">{upper}</clipPath><clipPath id="{uid}-d">{lower}</clipPath>'
            f'<mask id="{uid}-ma" maskUnits="userSpaceOnUse" {box}><rect {box} fill="#fff"/><g clip-path="url(#{uid}-u)">{cut(b)}</g></mask>'
            f'<mask id="{uid}-mb" maskUnits="userSpaceOnUse" {box}><rect {box} fill="#fff"/><g clip-path="url(#{uid}-d)">{cut(a)}</g></mask>')
    st = f'fill="none" stroke-width="{s:.1f}"'
    return (f'<defs>{defs}</defs>'
            f'<path class="lnk lnk-a" d="{a}" stroke="{ca}" {st} mask="url(#{uid}-ma)"/>'
            f'<path class="lnk lnk-b" d="{b}" stroke="{cb}" {st} mask="url(#{uid}-mb)"/>')


def wordmark(b, letters_colour, link_colours, uid='wm'):
    """Return (svg_markup, width, height) for the wordmark."""
    spec = b['fonts']['display']
    font = TTFont(CHAIN / spec['file'])
    axes = {k: v for k, v in spec['wordmark'].items()}
    font = instancer.instantiateVariableFont(font, axes)
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
    kern = kerning(font)
    upm = font['head'].unitsPerEm
    asc = font['hhea'].ascent
    text = b['wordmark'] + ('.' if b.get('wordmarkDot') else '')
    names = [cmap[ord(ch)] for ch in text]
    link_idx = set(b.get('linkLetters', []))

    x, placed = 0, []
    for i, gname in enumerate(names):
        if i:
            x += kern(names[i - 1], gname)
        placed.append((i, gname, x))
        x += hmtx[gname][0]
    total = x

    # links: the first two letters in linkLetters become an interlocking pair
    paths, ring_slots = [], []
    for i, gname, gx in placed:
        if i in link_idx:
            ring_slots.append((gname, gx))
            continue
        sp = SVGPathPen(gs)
        gs[gname].draw(TransformPen(sp, (1, 0, 0, -1, gx, asc)))
        is_dot = b.get('wordmarkDot') and i == len(text) - 1
        fill = colour(b, b['logo']['dot']) if is_dot else letters_colour
        paths.append(f'<path class="{"wm-dot" if is_dot else "wm-l"}" d="{sp.getCommands()}" fill="{fill}"/>')

    links_svg = ''
    if len(ring_slots) >= 2:
        (ga, xa), (gb, xb) = ring_slots[:2]
        bounds = contour_bounds(gs, ga)
        outer, inner = bounds[0], bounds[1] if len(bounds) > 1 else bounds[0]
        stroke = ((outer[2] - outer[0]) - (inner[2] - inner[0]) + (outer[3] - outer[1]) - (inner[3] - inner[1])) / 4
        stroke *= 0.80                      # a touch lighter than the letters so the crossings stay open
        ox0, oy0, ox1, oy1 = outer
        grow = (oy1 - oy0) * 0.04           # and a touch taller, so the links read as the logo's feature
        top, bottom = asc - oy1 - grow, asc - oy0 + grow
        links_svg = f'<g class="wm-links">{link_pair(xa + ox0, xb + ox1, top, bottom, stroke, link_colours[0], link_colours[1], uid)}</g>'

    # tight viewBox around ink
    bp = BoundsPen(gs)
    ymin, ymax = 0, 0
    for i, gname, gx in placed:
        bb = BoundsPen(gs)
        gs[gname].draw(bb)
        if bb.bounds:
            ymin, ymax = min(ymin, bb.bounds[1]), max(ymax, bb.bounds[3])
    pad = upm * 0.02
    vb_y = asc - ymax - pad
    vb_h = (ymax - ymin) + 2 * pad
    vb_x = -pad
    vb_w = total + 2 * pad
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb_x:.0f} {vb_y:.0f} {vb_w:.0f} {vb_h:.0f}" '
           f'role="img" aria-label="{html.escape(b["name"])}"><title>{html.escape(b["name"])}</title>'
           f'<g class="wm-letters">{"".join(paths)}</g>{links_svg}</svg>')
    return svg, vb_w, vb_h


def mark(b, size=64, bg=None, scale=1.0, uid='mk'):
    """The two links on their own, centred in a square. bg draws a rounded tile."""
    ca, cb = (colour(b, c) for c in b['logo']['links'])
    span = size * 0.82 * scale
    h = span * 0.46
    stroke = h * 0.25
    x0, top = (size - span) / 2, (size - h) / 2
    tile = f'<rect width="{size}" height="{size}" rx="{size * 0.22:.1f}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{tile}'
            f'{link_pair(x0, x0 + span, top, top + h, stroke, ca, cb, uid)}</svg>')


# ── text outputs ─────────────────────────────────────────────────────────────

def replace_block(src, name, content):
    pat = re.compile(rf'(<!-- brand:{name} -->)(.*?)(<!-- /brand:{name} -->)', re.S)
    if not pat.search(src):
        sys.exit(f'index.html is missing the <!-- brand:{name} --> block')
    return pat.sub(lambda m: m.group(1) + content + m.group(3), src)


def main():
    b = load_brand()
    c = b['colours']
    version = hashlib.md5((CHAIN / 'brand.json').read_bytes()).hexdigest()[:8]
    out = CHAIN / 'brand'
    out.mkdir(exist_ok=True)

    wm_light, w, h = wordmark(b, colour(b, b['logo']['letters']), [colour(b, x) for x in b['logo']['links']])
    wm_ink, _, _ = wordmark(b, colour(b, b['logo']['ink']), [colour(b, x) for x in b['logo'].get('inkLinks', ['bubblegum', 'tangerine'])], uid='wmi')
    (out / 'wordmark.svg').write_text(wm_light)
    (out / 'wordmark-ink.svg').write_text(wm_ink)
    (out / 'mark.svg').write_text(mark(b))
    (CHAIN / 'icon.svg').write_text(mark(b, 64, bg=c['night'], scale=1.0, uid='ic'))
    ratio = w / h

    # runtime values
    runtime = {k: b[k] for k in ('name', 'wordmark', 'tagline', 'strap', 'description', 'perfectChain', 'hashtag', 'slug', 'siteUrl', 'status')}
    runtime['colours'] = c
    runtime['tiers'] = {'common': '#c3b9e6', 'uncommon': c['mint'], 'rare': c['sky'], 'epic': c['orchid'], 'legendary': c['tangerine'], 'mythical': c['lemon']}
    runtime['logoLinks'] = [colour(b, x) for x in b['logo']['links']]
    runtime['wordmarkRatio'] = round(ratio, 4)
    runtime['wordmarkSvg'] = wm_light
    runtime['version'] = version
    (CHAIN / 'js' / 'brand.js').write_text(
        '// Generated by tools/brand_build.py from chain/brand.json. Edit that file, not this one.\n'
        f'export const BRAND = {json.dumps(runtime, indent=2, ensure_ascii=False)};\n')

    d, bd = b['fonts']['display'], b['fonts']['body']
    css = ['/* Generated by tools/brand_build.py from chain/brand.json. */',
           f"@font-face {{ font-family: '{d['family']}'; src: url('../{d['file']}') format('woff'); font-weight: {d['weight']}; font-stretch: {d['stretch']}; font-display: swap; }}",
           f"@font-face {{ font-family: '{bd['family']}'; src: url('../{bd['file']}') format('woff'); font-weight: {bd['weight']}; font-display: swap; }}",
           ':root {']
    css += [f'  --{k}: {v};' for k, v in c.items()]
    css += [f'  --display: \'{d["family"]}\', \'Arial Rounded MT Bold\', system-ui, sans-serif;',
            f'  --body: \'{bd["family"]}\', system-ui, -apple-system, \'Segoe UI\', sans-serif;', '}']
    (CHAIN / 'css' / 'brand.css').write_text('\n'.join(css) + '\n')

    manifest = {
        'name': b['name'], 'short_name': b['name'], 'description': b['description'],
        'start_url': './', 'scope': './', 'display': 'standalone',
        'background_color': c['night'], 'theme_color': c['night'],
        'icons': [
            {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
            {'src': 'icon.svg', 'sizes': 'any', 'type': 'image/svg+xml'},
        ],
    }
    (CHAIN / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=2) + '\n')

    e = lambda s: html.escape(s, quote=True)
    title = f"{b['name']} — {b['tagline']}"
    desc = f"{b['strap']} {b['description']}"
    site = b['siteUrl']
    img = f"{site}og.png?v={version}"
    alt = f"{b['name']}: {b['tagline']} {b['strap']}"
    seo = b.get('seo', {})
    page_title = seo.get('title', title)          # search results; social cards keep the brand title
    page_desc = seo.get('description', desc)
    same_as = [u for u in b.get('social', {}).values() if u]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebSite', '@id': f'{site}#website', 'url': site, 'name': b['name'], 'description': page_desc,
         'inLanguage': 'en-GB', 'publisher': {'@id': f'{site}#org'}},
        {'@type': 'Organization', '@id': f'{site}#org', 'name': b['name'], 'url': site,
         'logo': f'{site}icons/icon-512.png', **({'sameAs': same_as} if same_as else {})},
        {'@type': ['VideoGame', 'WebApplication'], '@id': f'{site}#game', 'name': b['name'], 'url': site,
         'description': page_desc, 'image': f'{site}og.png', 'genre': seo.get('genre', ['Quiz']),
         'gamePlatform': 'Web browser', 'applicationCategory': 'GameApplication', 'operatingSystem': 'Any',
         'playMode': 'SinglePlayer', 'isAccessibleForFree': True, 'inLanguage': 'en-GB',
         'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'GBP'}, 'publisher': {'@id': f'{site}#org'}},
    ]}
    ld_json = json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    head = f'''
<title>{e(page_title)}</title>
<meta name="description" content="{e(page_desc)}">
<meta name="theme-color" content="{c['night']}">
<meta name="application-name" content="{e(b['name'])}">
<meta name="apple-mobile-web-app-title" content="{e(b['name'])}">
<link rel="canonical" href="{e(site)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{e(b['name'])}">
<meta property="og:url" content="{e(site)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{e(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(b['strap'])}">
<meta name="twitter:image" content="{e(img)}">
<meta name="twitter:image:alt" content="{e(alt)}">
<link rel="icon" href="icon.svg?v={version}" type="image/svg+xml">
<link rel="icon" href="icons/icon-32.png?v={version}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v={version}">
<link rel="manifest" href="manifest.webmanifest?v={version}">
<link rel="preload" href="{d['file']}" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="css/brand.css?v={version}">
<script type="application/ld+json">{ld_json}</script>
'''
    header = f'''
  <a class="brand" href="#/" aria-label="{e(b['name'])} home"><img src="brand/wordmark.svg?v={version}" alt="{e(b['name'])}" width="{round(26 * ratio)}" height="26"></a>
  '''
    strap = f'<span class="strap">{e(b["strap"])}</span>'
    idx = CHAIN / 'index.html'
    src = idx.read_text()
    src = replace_block(src, 'head', head)
    src = replace_block(src, 'header', header)
    src = replace_block(src, 'strap', strap)
    idx.write_text(src)
    print(f'brand {b["name"]} v{version}: wordmark {w:.0f}x{h:.0f} units (ratio {ratio:.3f})')


if __name__ == '__main__':
    main()
