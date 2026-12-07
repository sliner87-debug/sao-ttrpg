"""
apply_interactive_maps_upgrade.py
=================================
Updates Declassified_Geospatial_Intelligence_Dossier.md,
SAO_100Mile_Merged_Master_Interactive_GIS_Map.html,
SAO_100Mile_New_Locations_Interactive_GIS_Map.html,
index.html, and sector1_25mile_interactive_map.html:
1. Injects real-world USA Street Addresses (streetAddress) into all 292 sites & Dossier markdown
2. Adds the dedicated 'Private Domains' Map Layer (covering Private Railways, Private Roads,
   Private Complexes, and Private Buildings/Estates) with interactive Leaflet vector polylines/perimeters,
   layer toggle checkboxes, sub-type filters, and Dossier/Popup badges across all web maps
3. Adds instant local USA Street Address filtering (street, route, city, state, 5-digit ZIP)
4. Adds live USA Street Address Geocoder (Nominatim countrycodes=us) with interactive target marker,
   distance/bearing from Washington Hub, and 3 nearest declassified installations
5. Displays USA Street Addresses and Private Domain classifications in POI cards, tooltips,
   3-tier popups, and Right Inspector Dossier
"""

import os
import re
import json
import shutil
from build_merged_map_data import generate_master_sites
from build_dossier_data import PRIVATE_DOMAIN_SITES_METADATA, EXTRA_CLASSIFIED_SITES
from usa_street_addresses import get_site_street_address, USA_STREET_ADDRESSES

SECTOR1_POI_ADDRESSES = {
    "ug_1": "350 NJ-31, Oxford, NJ 07863",
    "ug_2": "450 Tunnel Rd, Asbury (Bethlehem Twp), NJ 08802",
    "ug_3": "215 Sarepta Rd, Columbia (White Twp), NJ 07832",
    "ug_4": "150 Roseville Tunnel Rd, Byram Twp, NJ 07821",
    "ug_5": "1050 Mountain Rd, Roxbury Twp (Netcong), NJ 07857",
    "ug_6": "95 Pleasant Hill Rd, Chester, NJ 07930",
    "ug_7": "120 Mine Hill Rd, Oxford, NJ 07863",
    "ug_8": "625 Mount Hope Rd, Wharton (Rockaway Twp), NJ 07885",
    "ug_9": "30 Plant St, Ogdensburg, NJ 07439",
    "ug_10": "450 Green Pond Rd, Hibernia (Rockaway Twp), NJ 07842",
    "ug_11": "726 Durham St, Hellertown, PA 18055",
    "ug_12": "355 Shades of Death Rd, Great Meadows (Hope Twp), NJ 07838",
    "ug_13": "700 Parker Rd, Picatinny Arsenal, NJ 07806",
    "uw_1": "34 Merrill Creek Rd, Washington, NJ 07882",
    "uw_2": "1220 Lebanon-Stanton Rd, Lebanon, NJ 08833",
    "uw_3": "68 Van Syckels Rd, Clinton, NJ 08809",
    "uw_4": "260 Lakeside Blvd, Hopatcong, NJ 07843",
    "uw_5": "185 Port Colden Rd, Washington, NJ 07882",
    "uw_6": "400 E Main St, Pen Argyl, PA 18072",
    "surf_1": "100 Belvidere Ave (NJ-31 & NJ-57), Washington, NJ 07882",
    "surf_2": "25 Railroad Ave, Washington, NJ 07882",
    "surf_3": "100 Main St, Bloomsbury, NJ 08804",
    "surf_4": "45 Changewater Rd, Washington, NJ 07882",
    "surf_5": "200 Pequest Rd, Andover (Green Twp), NJ 07821",
    "surf_6": "99 Elizabeth St, Phillipsburg, NJ 08865",
    "surf_7": "210 Cokesbury Rd, High Bridge, NJ 08829",
    "el_1": "100 Station Rd, Columbia (Knowlton Twp), NJ 07832",
    "el_2": "1700 River Rd, Mt Bethel, PA 18343",
    "el_3": "50 Changewater Rd, Glen Gardner, NJ 08826",
    "el_4": "101 Founders Way, Bethlehem, PA 18015",
    "el_5": "555 Mt Pisgah Ave, Blairstown, NJ 07825",
    "el_6": "330 State Park Rd, Hope, NJ 07844",
    "el_7": "500 NJ-15 N, Picatinny Arsenal, NJ 07806",
    "el_8": "80 Point Mountain Rd, Washington, NJ 07882",
}

SECTOR1_PRIVATE_DOMAINS_POIS = [
    {
        "id": "pd_1",
        "siteId": "rutherford_stuyvesant_tranquillity_estate",
        "name": "Rutherfurd Stuyvesant Tranquillity Estate & Private L&HR Rail Spur",
        "lat": 40.9165,
        "lon": -74.8125,
        "type": "Private Building & Estate / Private Railway Spur & 20-Mi Carriage Roads",
        "elev": "640 ft ASL (Subterranean Vaults: 595 ft ASL)",
        "length": "5,000 Private Acres • 20 Miles of Private Roads",
        "status": "Private Baronial Estate / Restricted Gateways & State Park Easement",
        "desc": "Gilded Age 5,000-acre private domain in Allamuchy, NJ. Featured the 40-room Tranquillity Mansion, 20 miles of gated macadam carriage roads, a 1,000-acre fenced elk preserve, subterranean brick steam tunnels, and a dedicated private railroad siding on the Lehigh & Hudson River Railway.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.9165,-74.8125",
        "address": "1000 County Route 517 (Tranquillity Farms), Allamuchy, NJ 07820"
    },
    {
        "id": "pd_2",
        "siteId": "blair_academy_private_campus_vaults",
        "name": "John I. Blair Private Campus, Road Grid & Steam Tunnels",
        "lat": 40.9852,
        "lon": -74.9575,
        "type": "Private Complex / Private Road Loop & Subterranean Steam Vaults",
        "elev": "500 ft ASL (Steam Tunnels: 460 ft ASL)",
        "length": "463 Private Hilltop Acres",
        "status": "Active Private Gated Academic Complex (Blairstown, NJ)",
        "desc": "Endowed in 1848 by railroad titan John Insley Blair. Features heavy Richardsonian Romanesque limestone buildings linked by private gated campus roads, subterranean coal-steam utility tunnels, private waterworks, and the historic Blairstown Railway terminus.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.9852,-74.9575",
        "address": "2 Park St, Blairstown, NJ 07825"
    },
    {
        "id": "pd_3",
        "siteId": "mars_wrigley_private_rail_complex",
        "name": "Mars Wrigley Private Industrial Complex & Freight Rail Sidings",
        "lat": 40.8615,
        "lon": -74.8260,
        "type": "Private Railway & Private Corporate Manufacturing Complex",
        "elev": "585 ft ASL (Subterranean Silo Vaults: 555 ft ASL)",
        "length": "115 Gated Acres • Multi-Track Private Industrial Rail Spur",
        "status": "Strictly Private Corporate Complex & Active Private Freight Siding",
        "desc": "Sprawling 115-acre gated corporate R&D and manufacturing complex in Hackettstown, NJ, served by dedicated private industrial railroad spurs branching off the former DL&W Morris & Essex Line directly into secure bulk sugar and cocoa silo bays.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.8615,-74.8260",
        "address": "800 High St, Hackettstown, NJ 07840"
    },
    {
        "id": "pd_4",
        "siteId": "ingersoll_rand_private_foundry_rail_grid",
        "name": "Ingersoll-Rand 200-Acre Private Foundry & 15-Mile Internal Railway",
        "lat": 40.6965,
        "lon": -75.1745,
        "type": "Private Railway / Private Heavy Industrial Complex & Test Mine",
        "elev": "395 ft ASL (Subterranean Drill Test Mine: 335 ft ASL)",
        "length": "200 Private Acres • 15 Miles of Internal Private Railway Track",
        "status": "Restricted Private Foundry & Industrial Complex (Phillipsburg, NJ)",
        "desc": "Built in 1903 to manufacture rock drills, air compressors, and U.S. Navy submarine pumps. Operated a 15-mile internal private railway (where America's first diesel-electric locomotive worked in 1924), private roads, and a subterranean bedrock test mine beneath the plant.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.6965,-75.1745",
        "address": "942 Memorial Pkwy, Phillipsburg, NJ 08865"
    },
    {
        "id": "pd_5",
        "siteId": "duke_farms_private_roads_vaults",
        "name": "Duke Farms 2,740-Acre Private Domain, 18-Mile Road Grid & Tunnels",
        "lat": 40.5495,
        "lon": -74.6240,
        "type": "Private Road Network / Walled Estate & Subterranean Tunnels",
        "elev": "115 ft ASL (Hydraulic Tunnels & Vaults: 65 ft ASL)",
        "length": "2,740 Walled Acres • 18 Miles of Private Roads • 9 Lakes",
        "status": "Private Foundation Domain (Doris Duke Foundation)",
        "desc": "Assembled by tobacco and electric-power tycoon James Buchanan Duke. Enclosed by 2.5 miles of stone walls and guarded gatehouses with 18 miles of private carriage roads, stone underpass tunnels, a private Raritan River pumping tunnel, and a 150,000-sq-ft unfinished mansion vault.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.5495,-74.6240",
        "address": "1112 Dukes Pkwy W, Hillsborough, NJ 08844"
    },
    {
        "id": "pd_6",
        "siteId": "natirar_ladd_estate_private_rail_spur",
        "name": "Natirar (Ladd / King of Morocco Estate) Private Roads & Rail Spur",
        "lat": 40.7185,
        "lon": -74.6565,
        "type": "Private Building & Estate / Private Road Network & Rail Siding",
        "elev": "465 ft ASL (Subterranean Vaults: 415 ft ASL)",
        "length": "500 Private Acres • 40-Room Tudor Mansion",
        "status": "Private Luxury Resort Enclave & Former Royal Compound",
        "desc": "Built 1907–1912 by financier Walter Graeme Ladd and Kate Macy Ladd; owned 1983–2003 by King Hassan II of Morocco. Features a 40-room hilltop Tudor mansion, 2-mile gated private road network over the North Branch Raritan River, and a private rail siding at Gladstone.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.7185,-74.6565",
        "address": "2 Main St, Peapack-Gladstone, NJ 07977"
    },
    {
        "id": "pd_7",
        "siteId": "florham_twombly_vanderbilt_private_rail",
        "name": "Florham (Vanderbilt-Twombly Estate) Mansion, Private Railway & Steam Tunnel",
        "lat": 40.7755,
        "lon": -74.4320,
        "type": "Private Building & Estate / Private Railway Spur & 1,800-Ft Tunnel",
        "elev": "285 ft ASL (Steam Tunnel: 235 ft ASL)",
        "length": "110-Room Palace • 1,800-Ft Walk-Through Subterranean Brick Tunnel",
        "status": "Private University Campus (FDU) & Corporate Enclave",
        "desc": "Designed by McKim, Mead & White and Frederick Law Olmsted (1897) for Florence Vanderbilt Twombly. Featured a dedicated private DL&W railroad coal spur feeding a private powerhouse linked to the 110-room mansion by a 1,800-ft subterranean brick steam tunnel.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.7755,-74.4320",
        "address": "285 Madison Ave (NJ Route 124), Madison, NJ 07940"
    },
    {
        "id": "pd_8",
        "siteId": "bell_labs_murray_hill_private_complex",
        "name": "Bell Labs Murray Hill Private R&D Complex & Anechoic Vault",
        "lat": 40.6835,
        "lon": -74.4005,
        "type": "Private Complex / Subterranean Utility Corridors & Anechoic Vault",
        "elev": "390 ft ASL (Subterranean Vaults: 330 ft ASL)",
        "length": "200 Gated Acres • 2,000,000+ Sq Ft Interconnected Labs",
        "status": "Strictly Private Corporate R&D Complex (Nokia Bell Labs)",
        "desc": "Opened in 1941 in the Watchung Mountains; birthplace of the transistor, laser, solar cell, and UNIX. Contains miles of subterranean gas/power service tunnels, gated private security roads, and the world's quietest Free-Field Anechoic Chamber (-9.4 dBA).",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.6835,-74.4005",
        "address": "600 Mountain Ave, New Providence (Murray Hill), NJ 07974"
    },
    {
        "id": "pd_9",
        "siteId": "steel_stacks_saucon_private_plant_rail",
        "name": "PB&NE 60-Mile Private Plant Railway (Bethlehem Steel / LVRM)",
        "lat": 40.6115,
        "lon": -75.3420,
        "type": "Private Railway / Heavy Industrial Intermodal & Slag Rail Network",
        "elev": "255 ft ASL (Subterranean Scale & Dumper Pits: 215 ft ASL)",
        "length": "60+ Miles of Private Heavy-Axle Industrial Trackage",
        "status": "Active Private Industrial Railroad (Lehigh Valley Rail Management)",
        "desc": "Chartered in 1910 as the captive private plant railroad of Bethlehem Steel. Operated 60+ miles of heavy-duty internal trackage hauling 200-ton molten iron torpedo cars, battleship armor plate, and glowing slag trains across the 1,800-acre Saucon complex.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.6115,-75.3420",
        "address": "1170 E 3rd St & Shimersville Rd, Bethlehem, PA 18015"
    },
    {
        "id": "pd_10",
        "siteId": "smokey_ridge_tuxedo_park_private_roads",
        "name": "Tuxedo Park 5,000-Acre Gated Enclave, 30-Mi Private Roads & Loomis Lab",
        "lat": 41.1945,
        "lon": -74.2055,
        "type": "Private Road Network / Armed-Gate Enclave & Private Physics Lab",
        "elev": "760 ft ASL (Bedrock Vaults: 690 ft ASL)",
        "length": "5,000 Walled Acres • 30 Miles of Private Mountain Roads",
        "status": "Strictly Gated Private Village with 24/7 Police Gatehouse",
        "desc": "Built in 1885 by Pierre Lorillard IV as America's first gated private preserve with 30 miles of private roads. Hosts Tower House, where millionaire physicist Alfred Lee Loomis operated the private laboratory that pioneered Allied microwave radar and atomic clocks.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=41.1945,-74.2055",
        "address": "100 Route 17 (South Gatehouse), Tuxedo Park, NY 10987"
    },
    {
        "id": "pd_11",
        "siteId": "ringwood_manor_cooper_hewitt_private_rail",
        "name": "Ringwood Manor & Cooper-Hewitt Private Iron Domain & Rail Branch",
        "lat": 41.1395,
        "lon": -74.2545,
        "type": "Private Building & Estate / Private Mining Railway & Haul Roads",
        "elev": "360 ft ASL (Subterranean Tunnel & Flooded Mine Shafts: 160 ft ASL)",
        "length": "51-Room Manor • Private Ringwood Branch Railway & Mine Roads",
        "status": "Historic Ironmaster Estate & Restricted Superfund Mine Domain",
        "desc": "Seat of the 20,000-acre Cooper-Hewitt iron empire (1740–1945). Linked the 51-room Ringwood Manor, subterranean brick service tunnel, private mountain haulage roads, and the private Ringwood Branch railway serving the deep Peters and Cannon magnetite mines.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=41.1395,-74.2545",
        "address": "1304 Sloatsburg Rd, Ringwood, NJ 07456"
    },
    {
        "id": "pd_12",
        "siteId": "kykuit_rockefeller_private_roads_bunker",
        "name": "Kykuit (Rockefeller Pocantico Hills) 45-Mi Private Roads & Nuclear Bunker",
        "lat": 41.0895,
        "lon": -73.8445,
        "type": "Private Road Network / Dynastic Compound & Cold War Fallout Bunker",
        "elev": "500 ft ASL (Subterranean Galleries & Bunker: 430 ft ASL)",
        "length": "3,400 Private Acres • 45 Miles of Private Stone Carriage Roads",
        "status": "Private Rockefeller Family Enclave & Historic Compound",
        "desc": "John D. Rockefeller's 3,400-acre Pocantico Hills domain. Features the 40-room Kykuit hilltop mansion, multi-level subterranean art galleries, a blast-hardened Cold War nuclear shelter built by Nelson Rockefeller, and 45 miles of private stone-bridged carriage roads.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=41.0895,-73.8445",
        "address": "200 Lake Rd (Pocantico Hills), Sleepy Hollow, NY 10591"
    },
    {
        "id": "pd_13",
        "siteId": "ohec_otto_kahn_private_castle_railway",
        "name": "Oheka Castle (Otto Kahn Estate) 127-Room Megastructure & Private Rail Spur",
        "lat": 40.8285,
        "lon": -73.4485,
        "type": "Private Building & Estate / Private 2-Mile LIRR Railway Spur",
        "elev": "395 ft ASL (Subterranean Service Tunnels: 345 ft ASL)",
        "length": "109,000 Sq Ft (127 Rooms) • 2-Mile Private Railroad Spur",
        "status": "Private Historic Castle & Gated Country Club Enclave",
        "desc": "Second-largest private house ever built in America (1919) by railroad financier Otto H. Kahn atop the highest point on Long Island. Served by a private 2-mile LIRR railroad spur and a vast network of subterranean concrete service tunnels and vaults.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.8285,-73.4485",
        "address": "135 W Gate Dr, Huntington, NY 11743"
    },
    {
        "id": "pd_14",
        "siteId": "bryn_athyn_pitcairn_glencairn_private_complex",
        "name": "Bryn Athyn Pitcairn Private Castle Complex & Private Railway Siding",
        "lat": 40.1375,
        "lon": -75.0675,
        "type": "Private Complex / Medieval Stone Castles & Private Rail Station",
        "elev": "310 ft ASL (Subterranean Crypts & Steam Tunnels: 260 ft ASL)",
        "length": "3 Monumental Stone Castles/Cathedrals • Private Quarry & Rail Spur",
        "status": "Private Historic Landmark Complex (Glencairn & Cairnwood)",
        "desc": "Built 1892–1939 by PRR rail executive and PPG founder John Pitcairn Jr. and son Raymond Pitcairn. Encompasses Cairnwood Mansion, the 9-story granite fortress of Glencairn Castle, private craft foundries, subterranean utility tunnels, and a private Reading RR station.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.1375,-75.0675",
        "address": "1001 Cathedral Rd, Bryn Athyn, PA 19009"
    },
    {
        "id": "pd_15",
        "siteId": "nemours_dupont_private_estate_vaults",
        "name": "Nemours & Brandywine DuPont Walled Private Estate & Rail Siding",
        "lat": 39.7765,
        "lon": -75.5565,
        "type": "Private Building & Estate / Walled Enclave & Subterranean Tunnel",
        "elev": "265 ft ASL (Subterranean Tunnel & Plant Vaults: 210 ft ASL)",
        "length": "3,000 Walled Acres • 77-Room Mansion • 9-Ft Glass-Capped Security Wall",
        "status": "Private Foundation Estate (Nemours Foundation, Wilmington, DE)",
        "desc": "Built 1909–1910 by munitions titan Alfred I. du Pont. Surrounded by a 9-ft stone wall topped with broken glass, featuring a 77-room mansion, subterranean concrete tunnel, private ice/bottling plant, miles of private roads, and adjacent Brandywine powder-mill rail spurs.",
        "streetview": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=39.7765,-75.5565",
        "address": "850 Alapocas Dr, Wilmington, DE 19803"
    }
]


def upgrade_dossier_markdown():
    print("=== UPGRADING DECLASSIFIED_GEOSPATIAL_INTELLIGENCE_DOSSIER.MD WITH USA STREET ADDRESSES & PRIVATE DOMAINS LAYER ===")
    dossier_path = "Declassified_Geospatial_Intelligence_Dossier.md"
    with open(dossier_path, "r", encoding="utf-8") as f:
        text = f.read()

    # Replace or inject **USA Street Address:** and **Map Layer Classification:** right after **Origin Coordinates (WGS84):**
    def repl_entry(match):
        header_line = match.group(1)
        site_id = match.group(2).strip()
        site_name = match.group(3).strip()
        rest_block = match.group(4)
        addr = get_site_street_address(site_id, site_name)
        addr_line = f"**USA Street Address:** `{addr}`  \n"
        if site_id in PRIVATE_DOMAIN_SITES_METADATA:
            pd = PRIVATE_DOMAIN_SITES_METADATA[site_id]
            layer_line = f"**Map Layer Classification:** `Private Domains ({pd['privateDomainType']} — {pd['privateAccessStatus']})`  \n"
        else:
            layer_line = ""

        # Clean existing injected lines to stay idempotent
        rest_block = re.sub(r'\*\*USA Street Address:\*\*\s*`.*?`\s*\n', '', rest_block)
        rest_block = re.sub(r'\*\*Map Layer Classification:\*\*\s*`.*?`\s*\n', '', rest_block)

        rest_block = re.sub(
            r'(\*\*Origin Coordinates \(WGS84\):\*\*\s*`.*?`\s*\n)',
            r'\1' + addr_line + layer_line,
            rest_block,
            count=1
        )
        return header_line + rest_block

    pattern = re.compile(r'(###\s*\[([^\]]+)\]\s*([^\n]+)\n)(.*?)(?=\n###\s*\[|\Z)', re.DOTALL)
    updated_text = pattern.sub(repl_entry, text)

    with open(dossier_path, "w", encoding="utf-8") as f:
        f.write(updated_text)
    print(f"Injected USA Street Addresses and Private Domains Layer metadata into {dossier_path}!")


def upgrade_master_map():
    print("=== UPGRADING MASTER INTERACTIVE GIS MAP WITH 'PRIVATE DOMAINS' LAYER ===")
    sites = generate_master_sites()
    private_count = sum(1 for s in sites if s.get("privateDomain"))
    print(f"Generated {len(sites)} sites ({private_count} in 'Private Domains' layer) for integration.")

    map_path = "SAO_100Mile_Merged_Master_Interactive_GIS_Map.html"
    with open(map_path, "r", encoding="utf-8") as f:
        html = f.read()

    # 1. Update Title and Headers
    html = re.sub(
        r'<title>.*?</title>',
        f'<title>SAO 100–125-Mile Merged Master Interactive GIS Map ({len(sites)} Declassified Sites + Private Domains Layer)</title>',
        html
    )
    html = re.sub(
        r'SAO 100(?:–125)?-Mile Concentric Multi-Scan GIS Map — Merged Master Deliverable \(\d+ Sites\)',
        f'SAO 100–125-Mile Concentric Multi-Scan GIS Map — Merged Master Deliverable ({len(sites)} Sites)',
        html
    )

    # 1b. Add .halo-private-domain CSS if not present
    if ".halo-private-domain" not in html:
        halo_css = """
    .halo-private-domain {
      box-shadow: 0 0 0 2.5px #f59e0b, 0 0 14px 4px rgba(245, 158, 11, 0.85);
    }
"""
        html = html.replace(".halo-baseline-58 {", halo_css + "    .halo-baseline-58 {")

    # 1c. Add Quick 'Private Domains' Layer Toggle button in #desktop-header and #quick-map-dock if not present
    if 'id="header-private-domains-btn"' not in html:
        header_btn = """
      <!-- Toggle 'Private Domains' Map Layer -->
      <button id="header-private-domains-btn" onclick="togglePrivateDomainsLayerQuick()" class="px-2.5 py-1.5 rounded-lg bg-amber-950/80 border border-amber-500/70 hover:bg-amber-900 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer" title="Toggle 'Private Domains' Layer (Private Railways, Roads, Complexes, Buildings)">
        <i class="fa-solid fa-train-subway text-amber-400"></i>
        <span>Private Domains (${private_count})</span>
      </button>
""".replace("${private_count}", str(private_count))
        html = html.replace('<!-- Toggle Inspector Dossier -->', header_btn + '\n      <!-- Toggle Inspector Dossier -->')

    if 'id="dock-private-domains-btn"' not in html:
        dock_btn = f"""
    <button onclick="togglePrivateDomainsLayerQuick()" id="dock-private-domains-btn" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-950/90 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/60 text-xs font-bold transition shadow cursor-pointer" title="Toggle 'Private Domains' Layer">
      <i class="fa-solid fa-train-subway"></i> <span>Private Domains ({private_count})</span>
    </button>"""
        html = html.replace('id="dock-dossier-btn"', 'id="dock-dossier-btn"')
        html = re.sub(
            r'(<button onclick="toggleRightDossier\(\)" id="dock-dossier-btn".*?</button>)',
            r'\1' + dock_btn,
            html,
            count=1,
            flags=re.DOTALL
        )

    # 2. Update visible count indicator in header / counter
    html = re.sub(
        r'<strong id="visible-count"[^>]*>\d+</strong> of <strong[^>]*>\d+</strong> sites',
        f'<strong id="visible-count" class="text-cyan-400 font-bold">{len(sites)}</strong> of <strong class="text-slate-200">{len(sites)}</strong> sites',
        html
    )

    # 3. Update Dataset Origin buttons AND inject the dedicated 'Private Domains' Layer Control Box
    # First remove any previous #private-domains-layer-box if re-running
    html = re.sub(
        r'<!-- Dedicated \'Private Domains\' Separate Map Layer & Sub-Type Filter -->\s*<div class="p-2 rounded-lg bg-amber-950/30[^>]*id="private-domains-layer-box">.*?</div>\s*</div>\s*',
        '',
        html,
        flags=re.DOTALL
    )

    old_origin_block = re.search(r'<div class="grid grid-cols-2 gap-1 text-\[10px\] font-semibold" id="origin-filter-group">.*?</div>', html, re.DOTALL)
    if old_origin_block:
        new_origin_block = f"""<!-- Dedicated 'Private Domains' Separate Map Layer & Sub-Type Filter -->
          <div class="p-2 rounded-lg bg-amber-950/30 border border-amber-500/50 space-y-1.5 mb-2" id="private-domains-layer-box">
            <div class="flex items-center justify-between">
              <label class="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-amber-300">
                <input type="checkbox" id="toggle-private-domains-layer" checked onchange="togglePrivateDomainsMapLayer(this.checked)" class="accent-amber-500 cursor-pointer w-3.5 h-3.5">
                <span>🏛️ 'Private Domains' Layer</span>
              </label>
              <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[9px] border border-amber-500/40">{private_count} SITES + VECTORS</span>
            </div>
            <div class="text-[9.5px] text-slate-300 leading-tight">
              Covers Private Railways, Private Roads, Private Complexes &amp; Private Buildings/Estates.
            </div>
            <div class="grid grid-cols-2 gap-1 text-[9.5px] font-semibold" id="private-domain-filter-group">
              <button class="px-1.5 py-1 rounded bg-cyan-600 text-white pd-btn col-span-2" data-pd="all" onclick="setPrivateDomainFilter('all')">🌐 SHOW ALL LAYERS ({len(sites)})</button>
              <button class="px-1.5 py-1 rounded bg-slate-950 text-amber-300 border border-amber-600/70 hover:bg-amber-950/80 pd-btn col-span-2" data-pd="only_private" onclick="setPrivateDomainFilter('only_private')">🔒 ISOLATE 'PRIVATE DOMAINS' LAYER ({private_count})</button>
              <button class="px-1.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400 pd-btn" data-pd="Private Railway" onclick="setPrivateDomainFilter('Private Railway')">🚂 Private Railways</button>
              <button class="px-1.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400 pd-btn" data-pd="Private Road Network" onclick="setPrivateDomainFilter('Private Road Network')">🛣️ Private Roads</button>
              <button class="px-1.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400 pd-btn" data-pd="Private Complex" onclick="setPrivateDomainFilter('Private Complex')">🏭 Private Complexes</button>
              <button class="px-1.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-400 pd-btn" data-pd="Private Building & Estate" onclick="setPrivateDomainFilter('Private Building & Estate')">🏰 Private Buildings</button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1 text-[10px] font-semibold" id="origin-filter-group">
            <button class="px-2 py-1 rounded bg-cyan-600 text-white border border-cyan-500 origin-btn col-span-2" data-origin="all" onclick="setOriginFilter('all')">🌐 ALL DECLASSIFIED SITES ({len(sites)})</button>
            <button class="px-2 py-1 rounded bg-slate-950 text-amber-300 border border-amber-600/60 hover:border-amber-400 origin-btn col-span-2" data-origin="private_domains" onclick="setOriginFilter('private_domains')">🏛️ LAYER: PRIVATE DOMAINS ({private_count} SITES)</button>
            <button class="px-2 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-amber-500 origin-btn" data-origin="baseline_58" onclick="setOriginFilter('baseline_58')">🏛️ BASELINE 58</button>
            <button class="px-2 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-purple-500 origin-btn" data-origin="sector1_3d" onclick="setOriginFilter('sector1_3d')">🛰️ SECTOR 1 & 3D</button>
            <button class="px-2 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-cyan-500 origin-btn" data-origin="new_168" onclick="setOriginFilter('new_168')">✨ NEW 168</button>
            <button class="px-2 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800 hover:border-emerald-500 origin-btn" data-origin="classified_extra" onclick="setOriginFilter('classified_extra')">🔒 CLASSIFIED EXTRA</button>
          </div>"""
        html = html.replace(old_origin_block.group(0), new_origin_block)

    # 4. Replace <script id="locations-data" type="application/json">...</script>
    sites_json_str = json.dumps(sites, ensure_ascii=False)
    open_tag = '<script id="locations-data" type="application/json">\n'
    close_tag = '\n  </script>'
    s_start = html.find('<script id="locations-data" type="application/json">')
    if s_start != -1:
        s_end = html.find('</script>', s_start) + len('</script>')
        html = html[:s_start] + open_tag + sites_json_str + close_tag + html[s_end:]

    # 5. Update getMarkerIcon(site) so Private Domain sites have a distinctive gold/amber halo and icon
    old_marker_icon = re.search(r'function getMarkerIcon\(site\)\s*\{.*?\n    \}', html, re.DOTALL)
    new_marker_icon = """function getMarkerIcon(site) {
      const isPrivate = !!site.privateDomain;
      const catColor = isPrivate && filterPrivateDomain !== 'all' ? '#d97706' : (CATEGORY_COLORS[site.category] || '#94a3b8');
      let haloClass = '';
      
      if (isPrivate) {
        haloClass = "halo-private-domain";
      } else if (site.origin === "new_168") {
        haloClass = "halo-new-168";
      } else if (site.origin === "baseline_58") {
        haloClass = "halo-baseline-58";
      } else {
        haloClass = "halo-sector1-poi";
      }

      let iconChar = site.category === 'safe_zone' ? '🏛️' :
                     site.category === 'mine' ? '⛏️' :
                     site.category === 'dungeon' ? '💀' : '🌲';
      if (site.origin === 'private_domains') {
        iconChar = site.privateDomainType === 'Private Railway' ? '🚂' :
                   site.privateDomainType === 'Private Road Network' ? '🛣️' :
                   site.privateDomainType === 'Private Complex' ? '🏭' : '🏰';
      }

      return L.divIcon({
        className: 'custom-site-icon',
        html: `<div class="marker-pin marker-ring ${haloClass} w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow" style="background-color: ${catColor};">
                <span>${iconChar}</span>
               </div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });
    }"""
    if old_marker_icon:
        html = html.replace(old_marker_icon.group(0), new_marker_icon)

    # 6. Upgrade Section 6 (renderDossier + Private Domains Layer Vector Overlays)
    dossier_js_replacement = """
    // =========================================================================
    // 6. 3-TIER EPISTEMIC DOSSIER RENDERING, PRIVATE DOMAINS LAYER & GEOCODER
    // =========================================================================
    let currentEpistemicTab = 'facts';
    let usaAddressMarker = null;
    let showPrivateDomainsLayer = true;
    let filterPrivateDomain = 'all';
    const privateDomainsVectorLayer = L.layerGroup().addTo(map);

    // Interactive Vector Polylines & Perimeters for the 'Private Domains' Map Layer
    const PRIVATE_DOMAINS_VECTORS = [
      {
        type: 'polyline',
        subType: 'Private Railway',
        siteId: 'rutherford_stuyvesant_tranquillity_estate',
        name: 'Tranquillity Estate Private L&HR Railway Spur & 20-Mi Carriage Road Axis',
        color: '#f59e0b',
        dashArray: '8, 5',
        coords: [[40.9310, -74.8280], [40.9225, -74.8190], [40.9165, -74.8125], [40.9040, -74.8050], [40.8920, -74.7980]]
      },
      {
        type: 'polyline',
        subType: 'Private Railway',
        siteId: 'mars_wrigley_private_rail_complex',
        name: 'Mars Wrigley Private Industrial Freight Railway Siding (Hackettstown)',
        color: '#fbbf24',
        dashArray: '6, 4',
        coords: [[40.8540, -74.8325], [40.8585, -74.8290], [40.8615, -74.8260], [40.8645, -74.8235]]
      },
      {
        type: 'polyline',
        subType: 'Private Railway',
        siteId: 'ingersoll_rand_private_foundry_rail_grid',
        name: 'Ingersoll-Rand 15-Mile Private Foundry Internal Railway Loop (Phillipsburg)',
        color: '#f59e0b',
        dashArray: '6, 4',
        coords: [[40.6920, -75.1840], [40.6965, -75.1745], [40.7010, -75.1660], [40.6950, -75.1640], [40.6920, -75.1840]]
      },
      {
        type: 'polyline',
        subType: 'Private Railway',
        siteId: 'steel_stacks_saucon_private_plant_rail',
        name: 'PB&NE 60-Mile Private Plant Railway & Saucon Slag Haulage Corridor (Bethlehem)',
        color: '#f59e0b',
        dashArray: '8, 4',
        coords: [[40.6145, -75.3720], [40.6140, -75.3670], [40.6115, -75.3420], [40.6090, -75.3150], [40.6050, -75.2980]]
      },
      {
        type: 'polyline',
        subType: 'Private Road Network',
        siteId: 'duke_farms_private_roads_vaults',
        name: 'Duke Farms 2,740-Acre Walled Domain & 18-Mile Private Road Grid (Hillsborough)',
        color: '#34d399',
        dashArray: '4, 4',
        coords: [[40.5580, -74.6380], [40.5580, -74.6090], [40.5390, -74.6090], [40.5390, -74.6380], [40.5580, -74.6380]]
      },
      {
        type: 'polyline',
        subType: 'Private Railway',
        siteId: 'florham_twombly_vanderbilt_private_rail',
        name: 'Florham Vanderbilt-Twombly Private DL&W Coal Spur & 1,800-Ft Subterranean Steam Tunnel',
        color: '#fbbf24',
        dashArray: '6, 4',
        coords: [[40.7685, -74.4210], [40.7720, -74.4265], [40.7755, -74.4320], [40.7795, -74.4360]]
      },
      {
        type: 'polyline',
        subType: 'Private Road Network',
        siteId: 'smokey_ridge_tuxedo_park_private_roads',
        name: 'Tuxedo Park 5,000-Acre Armed-Gate Enclave & 30-Mile Private Road Ring',
        color: '#38bdf8',
        dashArray: '5, 5',
        coords: [[41.2120, -74.2200], [41.2120, -74.1880], [41.1780, -74.1880], [41.1780, -74.2200], [41.2120, -74.2200]]
      },
      {
        type: 'polyline',
        subType: 'Private Road Network',
        siteId: 'kykuit_rockefeller_private_roads_bunker',
        name: 'Kykuit Rockefeller 3,400-Acre Domain & 45-Mile Private Carriage Road Labyrinth',
        color: '#38bdf8',
        dashArray: '5, 5',
        coords: [[41.1060, -73.8620], [41.1060, -73.8220], [41.0740, -73.8220], [41.0740, -73.8620], [41.1060, -73.8620]]
      },
      {
        type: 'polyline',
        subType: 'Private Railway',
        siteId: 'ohec_otto_kahn_private_castle_railway',
        name: 'Oheka Castle Private 2-Mile LIRR Spur (Cold Spring Harbor to Castle Bunker)',
        color: '#f59e0b',
        dashArray: '7, 5',
        coords: [[40.8365, -73.4515], [40.8320, -73.4500], [40.8285, -73.4485]]
      },
      {
        type: 'polyline',
        subType: 'Private Building & Estate',
        siteId: 'nemours_dupont_private_estate_vaults',
        name: 'Nemours DuPont 3,000-Acre Walled Estate Perimeter & Brandywine Powder Rail Spur',
        color: '#c084fc',
        dashArray: '5, 5',
        coords: [[39.7860, -75.5720], [39.7860, -75.5420], [39.7680, -75.5420], [39.7680, -75.5720], [39.7860, -75.5720]]
      }
    ];

    function renderPrivateDomainsVectors() {
      privateDomainsVectorLayer.clearLayers();
      if (!showPrivateDomainsLayer) return;

      PRIVATE_DOMAINS_VECTORS.forEach(vec => {
        if (filterPrivateDomain !== 'all' && filterPrivateDomain !== 'only_private' && vec.subType !== filterPrivateDomain) {
          return;
        }
        const line = L.polyline(vec.coords, {
          color: vec.color,
          weight: 3,
          opacity: 0.85,
          dashArray: vec.dashArray
        });
        line.bindTooltip(`<strong>🏛️ Private Domains Layer:</strong> ${vec.name}<br><span class="text-[10px] text-amber-300 font-mono">Sub-Type: ${vec.subType} (Click to inspect dossier)</span>`, {
          sticky: true
        });
        line.on('click', () => {
          if (vec.siteId) {
            selectSite(vec.siteId);
            openDossier();
          }
        });
        line.addTo(privateDomainsVectorLayer);
      });
    }

    function togglePrivateDomainsMapLayer(checked) {
      showPrivateDomainsLayer = !!checked;
      const cb = document.getElementById('toggle-private-domains-layer');
      if (cb) cb.checked = showPrivateDomainsLayer;
      if (showPrivateDomainsLayer) {
        if (!map.hasLayer(privateDomainsVectorLayer)) map.addLayer(privateDomainsVectorLayer);
      } else {
        if (map.hasLayer(privateDomainsVectorLayer)) map.removeLayer(privateDomainsVectorLayer);
      }
      renderPrivateDomainsVectors();
      renderMarkers();
    }

    function togglePrivateDomainsLayerQuick() {
      if (filterPrivateDomain === 'only_private') {
        setPrivateDomainFilter('all');
      } else {
        showPrivateDomainsLayer = true;
        const cb = document.getElementById('toggle-private-domains-layer');
        if (cb) cb.checked = true;
        if (!map.hasLayer(privateDomainsVectorLayer)) map.addLayer(privateDomainsVectorLayer);
        setPrivateDomainFilter('only_private');
      }
    }

    function setPrivateDomainFilter(val) {
      filterPrivateDomain = val;
      if (val !== 'all' && !showPrivateDomainsLayer) {
        showPrivateDomainsLayer = true;
        const cb = document.getElementById('toggle-private-domains-layer');
        if (cb) cb.checked = true;
        if (!map.hasLayer(privateDomainsVectorLayer)) map.addLayer(privateDomainsVectorLayer);
      }
      document.querySelectorAll('#private-domain-filter-group .pd-btn').forEach(btn => {
        if (btn.dataset.pd === val) {
          btn.classList.add('bg-amber-600', 'text-white');
          btn.classList.remove('bg-slate-950', 'bg-cyan-600');
        } else {
          btn.classList.remove('bg-amber-600', 'bg-cyan-600', 'text-white');
          btn.classList.add('bg-slate-950');
        }
      });
      renderPrivateDomainsVectors();
      renderMarkers();
    }

    function copyStreetAddress(addr, btnEl) {
      if (navigator.clipboard && addr) {
        navigator.clipboard.writeText(addr);
      }
      if (btnEl) {
        const orig = btnEl.innerHTML;
        btnEl.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i> Copied!';
        setTimeout(() => { btnEl.innerHTML = orig; }, 1500);
      }
    }

    function computeHaversineMiles(lat1, lon1, lat2, lon2) {
      const R = 3958.8;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function clearGeocodedAddress() {
      if (usaAddressMarker) {
        map.removeLayer(usaAddressMarker);
        usaAddressMarker = null;
      }
      const resBox = document.getElementById('usa-geocode-results');
      if (resBox) {
        resBox.classList.add('hidden');
        resBox.innerHTML = '';
      }
      const clrBtn = document.getElementById('clear-geocode-btn');
      if (clrBtn) clrBtn.classList.add('hidden');
    }

    function flyToGeocodedUsaAddress(lat, lng, displayName) {
      const numLat = parseFloat(lat);
      const numLng = parseFloat(lng);
      if (isNaN(numLat) || isNaN(numLng)) return;

      if (usaAddressMarker) {
        map.removeLayer(usaAddressMarker);
      }

      const distHub = computeHaversineMiles(HUB_ORIGIN[0], HUB_ORIGIN[1], numLat, numLng).toFixed(2);

      // Find 3 nearest declassified sites
      const nearest = RAW_LOCATIONS.map(s => ({
        site: s,
        d: computeHaversineMiles(numLat, numLng, s.lat, s.lng)
      })).sort((a, b) => a.d - b.d).slice(0, 3);

      const pinIcon = L.divIcon({
        className: 'usa-address-pin',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -16],
        html: `<div class="w-8 h-8 rounded-full bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center text-slate-950 font-black text-sm animate-bounce"><i class="fa-solid fa-location-dot"></i></div>`
      });

      const popupHtml = `
        <div class="p-2.5 space-y-2 text-xs font-sans max-w-[300px]">
          <div class="border-b border-slate-700 pb-1.5">
            <span class="text-[9px] font-mono uppercase font-bold text-amber-400 tracking-wider block">📍 VERIFIED USA STREET ADDRESS</span>
            <div class="font-bold text-white text-xs leading-snug mt-0.5">${displayName}</div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 text-[10px] font-mono bg-slate-950 p-2 rounded border border-slate-800">
            <div>
              <span class="text-slate-500 block text-[8px]">WGS84 COORDS</span>
              <span class="text-cyan-300 font-bold">${numLat.toFixed(4)}°, ${numLng.toFixed(4)}°</span>
            </div>
            <div>
              <span class="text-slate-500 block text-[8px]">DISTANCE FROM HUB</span>
              <span class="text-amber-300 font-bold">${distHub} mi</span>
            </div>
          </div>
          <div class="space-y-1">
            <span class="text-[9px] font-mono uppercase font-bold text-cyan-400 block">Nearest Declassified Installations:</span>
            ${nearest.map(n => `
              <div onclick="selectSite('${n.site.id}'); openDossier();" class="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 cursor-pointer flex items-center justify-between text-[10px] transition">
                <span class="truncate font-semibold text-slate-200 max-w-[190px]">${n.site.name}</span>
                <span class="font-mono text-cyan-400 shrink-0 ml-1">${n.d.toFixed(2)} mi</span>
              </div>
            `).join('')}
          </div>
          <div class="flex gap-1.5 pt-1">
            <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayName)}" target="_blank" class="flex-1 py-1 px-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] text-center">
              <i class="fa-solid fa-diamond-turn-right mr-1"></i> Google Maps
            </a>
            <button onclick="clearGeocodedAddress()" class="py-1 px-2 rounded bg-rose-700 hover:bg-rose-600 text-white font-bold text-[10px] cursor-pointer">
              Remove Pin
            </button>
          </div>
        </div>
      `;

      usaAddressMarker = L.marker([numLat, numLng], { icon: pinIcon })
        .addTo(map)
        .bindPopup(popupHtml, { maxWidth: 320 });

      map.flyTo([numLat, numLng], 15, { duration: 1.2 });
      setTimeout(() => {
        if (usaAddressMarker) usaAddressMarker.openPopup();
      }, 1250);

      const clrBtn = document.getElementById('clear-geocode-btn');
      if (clrBtn) clrBtn.classList.remove('hidden');
    }

    async function geocodeUsaAddress(query) {
      const q = (query || '').trim();
      const resBox = document.getElementById('usa-geocode-results');
      if (!resBox) return;

      if (!q) {
        resBox.classList.remove('hidden');
        resBox.innerHTML = `<div class="text-amber-300 text-[11px] p-1">Enter a USA street address, city, state, or 5-digit ZIP code in the search box above.</div>`;
        return;
      }

      const localMatches = getFilteredSites();
      resBox.classList.remove('hidden');
      resBox.innerHTML = `<div class="text-cyan-400 text-[11px] p-1 flex items-center gap-2"><i class="fa-solid fa-satellite-dish fa-spin"></i> <span>Locating USA Street Address "${q}"...</span></div>`;

      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'en-US,en' } });
        const data = await resp.json();

        let htmlItems = '';
        if (localMatches.length > 0 && localMatches.length <= 5) {
          htmlItems += `<div class="text-[9px] font-mono uppercase font-bold text-cyan-400 px-1">Matching Declassified Sites (${localMatches.length}):</div>`;
          htmlItems += localMatches.map(s => `
            <div onclick="selectSite('${s.id}'); openDossier();" class="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-cyan-800/60 cursor-pointer transition">
              <div class="font-bold text-cyan-300 text-[11px] truncate">${s.name}</div>
              <div class="text-[10px] text-amber-300 font-mono truncate"><i class="fa-solid fa-location-dot mr-1"></i>${s.streetAddress || ''}</div>
            </div>
          `).join('');
        }

        if (data && data.length > 0) {
          htmlItems += `<div class="text-[9px] font-mono uppercase font-bold text-amber-400 px-1 pt-1 flex items-center justify-between"><span>USA Street Geocode Matches (${data.length}):</span><button onclick="clearGeocodedAddress()" class="text-rose-400 hover:underline">Close</button></div>`;
          htmlItems += data.map(item => {
            const safeName = (item.display_name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            return `
              <div onclick="flyToGeocodedUsaAddress(${item.lat}, ${item.lon}, '${safeName}')" class="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/60 cursor-pointer transition">
                <div class="font-bold text-amber-300 text-[11px] flex items-center gap-1"><i class="fa-solid fa-map-pin"></i> <span class="truncate">${item.display_name.split(',')[0]}</span></div>
                <div class="text-[10px] text-slate-300 leading-tight">${item.display_name}</div>
              </div>
            `;
          }).join('');
          resBox.innerHTML = htmlItems;
          flyToGeocodedUsaAddress(data[0].lat, data[0].lon, data[0].display_name);
        } else if (localMatches.length > 0) {
          resBox.innerHTML = htmlItems;
          selectSite(localMatches[0].id);
        } else {
          resBox.innerHTML = `<div class="text-rose-400 text-[11px] p-1">No USA street address found for "${q}". Try adding City, State, or ZIP (e.g., "100 Belvidere Ave, Washington, NJ 07882").</div>`;
        }
      } catch (err) {
        if (localMatches.length > 0) {
          selectSite(localMatches[0].id);
          resBox.classList.add('hidden');
        } else {
          resBox.innerHTML = `<div class="text-rose-400 text-[11px] p-1">Geocoder connection error: ${err.message}</div>`;
        }
      }
    }

    function setEpistemicTab(tabKey) {
      currentEpistemicTab = tabKey;
      ['facts', 'intel', 'lore'].forEach(k => {
        const btn = document.getElementById(`tab-btn-${k}`);
        const panel = document.getElementById(`tab-panel-${k}`);
        if (btn) {
          if (k === tabKey) {
            btn.className = `tab-btn tab-btn-${k} btn-epistemic-${k} px-2 py-1.5 rounded transition shadow ${
              k === 'facts' ? 'text-emerald-400 border border-emerald-500/40 bg-emerald-950/60' :
              k === 'intel' ? 'text-amber-400 border border-amber-500/40 bg-amber-950/60' :
              'text-purple-400 border border-purple-500/40 bg-purple-950/60'
            }`;
          } else {
            btn.className = `tab-btn tab-btn-${k} btn-epistemic-${k} px-2 py-1.5 rounded transition text-slate-400 hover:text-white border border-transparent bg-transparent`;
          }
        }
        if (panel) {
          if (k === tabKey) {
            panel.classList.remove('hidden');
          } else {
            panel.classList.add('hidden');
          }
        }
      });
    }

    function formatSectionText(txt) {
      if (!txt) return '';
      return txt.split('\\n').map(line => {
        line = line.trim();
        if (!line) return '';
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return `<div class="flex items-start gap-1.5"><span class="text-cyan-400 mt-0.5">•</span><span>${line.substring(2)}</span></div>`;
        }
        return `<p>${line}</p>`;
      }).join('');
    }

    function renderDossier(site) {
      const container = document.getElementById('dossier-content');
      const eraBadge = document.getElementById('dossier-era-badge');
      const safeAddr = (site.streetAddress || 'Washington Borough Hub, Warren County, NJ 07882').replace(/'/g, "\\'");

      const privateDomainBanner = site.privateDomain ? `
        <div class="p-2 rounded-lg bg-amber-950/40 border border-amber-500/60 space-y-0.5">
          <div class="flex items-center justify-between text-[10px] font-mono font-bold text-amber-300">
            <span>🏛️ LAYER: PRIVATE DOMAINS</span>
            <span class="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/50">${site.privateDomainType || 'Private Domain'}</span>
          </div>
          <div class="text-[11px] text-slate-200 font-medium">${site.privateAccessStatus || 'Restricted Private Domain'}</div>
        </div>
      ` : '';

      if (currentEra === 'pre_init') {
        eraBadge.textContent = 'Earth Mode (Pre-Init)';
        eraBadge.className = 'px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800';

        container.innerHTML = `
          <!-- Title & Badges -->
          <div class="space-y-1.5 border-b border-slate-800 pb-3">
            <h3 class="text-sm font-bold text-white tracking-tight">${site.preName || site.name}</h3>
            ${privateDomainBanner}
            <!-- USA Street Address Banner -->
            <div class="p-2 rounded-lg bg-slate-950 border border-amber-500/40 flex items-center justify-between gap-2">
              <div class="flex items-start gap-1.5 min-w-0">
                <i class="fa-solid fa-location-dot text-amber-400 mt-0.5 shrink-0"></i>
                <div class="min-w-0">
                  <span class="text-[8px] font-mono uppercase tracking-wider text-slate-400 block">USA STREET ADDRESS (USPS / E911)</span>
                  <span class="text-xs font-mono font-bold text-amber-300 break-words">${site.streetAddress || '100 Belvidere Ave, Washington, NJ 07882'}</span>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button onclick="copyStreetAddress('${safeAddr}', this)" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono border border-slate-700 transition cursor-pointer" title="Copy USA Street Address">
                  <i class="fa-regular fa-copy"></i> Copy
                </button>
                <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.streetAddress || site.name)}" target="_blank" class="px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 text-[10px] font-mono border border-amber-500/40 transition" title="Directions to Street Address">
                  <i class="fa-solid fa-diamond-turn-right"></i> Map
                </a>
              </div>
            </div>
            <div class="flex flex-wrap gap-1 text-[10px] pt-1">
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${site.ring}</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700 font-mono">Octant ${site.octant}</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${site.pass || 'Pass 1'}</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${site.sector || 'CORE'}</span>
              <span class="px-1.5 py-0.5 rounded font-mono ${site.verticalDatum === 'underground' ? 'bg-rose-950 text-rose-300 border border-rose-800' : site.verticalDatum === 'underwater' ? 'bg-blue-950 text-blue-300 border border-blue-800' : site.verticalDatum === 'elevated' ? 'bg-purple-950 text-purple-300 border border-purple-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'}">
                Datum: ${site.verticalDatum}
              </span>
              ${site.privateDomain ? `<span class="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700 font-bold">Layer: Private Domains</span>` : ''}
            </div>
          </div>

          <!-- 3-TIER EPISTEMIC TAB BAR -->
          <div class="epistemic-tab-bar grid grid-cols-3 gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800 text-[10px] font-bold uppercase tracking-wider mb-2">
            <button id="tab-btn-facts" class="tab-btn tab-btn-facts btn-epistemic-facts px-2 py-1.5 rounded transition ${currentEpistemicTab === 'facts' ? 'text-emerald-400 border border-emerald-500/40 bg-emerald-950/60 shadow' : 'text-slate-400 hover:text-white border border-transparent bg-transparent'}" onclick="setEpistemicTab('facts')">
              <i class="fa-solid fa-stamp mr-1"></i> 1. Facts
            </button>
            <button id="tab-btn-intel" class="tab-btn tab-btn-intel btn-epistemic-intel px-2 py-1.5 rounded transition ${currentEpistemicTab === 'intel' ? 'text-amber-400 border border-amber-500/40 bg-amber-950/60 shadow' : 'text-slate-400 hover:text-white border border-transparent bg-transparent'}" onclick="setEpistemicTab('intel')">
              <i class="fa-solid fa-user-secret mr-1"></i> 2. Intel
            </button>
            <button id="tab-btn-lore" class="tab-btn tab-btn-lore btn-epistemic-lore px-2 py-1.5 rounded transition ${currentEpistemicTab === 'lore' ? 'text-purple-400 border border-purple-500/40 bg-purple-950/60 shadow' : 'text-slate-400 hover:text-white border border-transparent bg-transparent'}" onclick="setEpistemicTab('lore')">
              <i class="fa-solid fa-book-skull mr-1"></i> 3. Lore
            </button>
          </div>

          <!-- TAB PANEL 1: VERIFIED FACTS -->
          <div id="tab-panel-facts" class="tab-panel space-y-2 ${currentEpistemicTab === 'facts' ? '' : 'hidden'}">
            <div class="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-800/40 space-y-1.5">
              <span class="text-[9px] font-mono uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1.5">
                <i class="fa-solid fa-circle-check"></i> SECTION I: VERIFIED PRIMARY-SOURCE FACTS
              </span>
              <div class="text-xs text-slate-200 leading-relaxed space-y-1">
                ${formatSectionText(site.verifiedFacts || site.preHistory)}
              </div>
              <div class="text-[9px] font-mono text-emerald-300/80 pt-1.5 border-t border-emerald-900/40">
                <strong>Archival Citations:</strong> ${site.citations || 'Declassified DoD/USACE Records & USGS 3DEP Survey'}
              </div>
            </div>
          </div>

          <!-- TAB PANEL 2: REPUTABLE UNVERIFIED INTEL -->
          <div id="tab-panel-intel" class="tab-panel space-y-2 ${currentEpistemicTab === 'intel' ? '' : 'hidden'}">
            <div class="p-2.5 rounded-lg bg-amber-950/20 border border-amber-800/40 space-y-1.5">
              <span class="text-[9px] font-mono uppercase font-bold text-amber-400 tracking-wider flex items-center gap-1.5">
                <i class="fa-solid fa-clipboard-question"></i> SECTION II: REPUTABLE YET UNVERIFIED SOURCES
              </span>
              <div class="text-xs text-slate-200 leading-relaxed space-y-1">
                ${formatSectionText(site.unverifiedIntel || 'Corroborated technical memoirs and defense trade reports.')}
              </div>
              <div class="text-[9px] font-mono text-amber-300/80 pt-1.5 border-t border-amber-900/40">
                <strong>Source Pedigree:</strong> ${site.intelSource || 'Investigative trade accounts, civil protection archives & retired engineering testimonies'}
              </div>
            </div>
          </div>

          <!-- TAB PANEL 3: RUMORS & URBAN LEGENDS (KERNEL OF TRUTH) -->
          <div id="tab-panel-lore" class="tab-panel space-y-2 ${currentEpistemicTab === 'lore' ? '' : 'hidden'}">
            <div class="p-2.5 rounded-lg bg-purple-950/20 border border-purple-800/40 space-y-2">
              <span class="text-[9px] font-mono uppercase font-bold text-purple-400 tracking-wider flex items-center gap-1.5">
                <i class="fa-solid fa-ghost"></i> SECTION III: RUMORS, HEARSAY & URBAN LEGENDS (KERNEL OF TRUTH)
              </span>
              <div class="space-y-1 bg-slate-950/50 p-2 rounded border border-purple-900/40">
                <span class="text-[9px] font-bold text-purple-300 uppercase flex items-center gap-1">
                  <i class="fa-solid fa-comment-dots"></i> The Folklore / Legend / Rumor:
                </span>
                <p class="text-xs text-slate-300 leading-relaxed">${site.urbanLegend || 'Regional exploration lore and rumors.'}</p>
              </div>
              <div class="space-y-1 bg-cyan-950/40 p-2 rounded border border-cyan-800/50">
                <span class="text-[9px] font-bold text-cyan-400 uppercase flex items-center gap-1">
                  <i class="fa-solid fa-atom"></i> Kernel of Historical & Physical Truth:
                </span>
                <p class="text-xs text-slate-200 leading-relaxed">${site.truthKernel || 'Historical installation activity giving rise to the lore.'}</p>
              </div>
            </div>
          </div>

          <!-- High-Res Reconnaissance Imagery Section -->
          <div class="space-y-1.5 pt-2 border-t border-slate-800">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1">
                <i class="fa-solid fa-camera"></i> High-Res Reconnaissance Imagery
              </span>
              <span class="text-[9px] font-mono text-slate-400">${(site.highResImagery || []).length} Plates</span>
            </div>
            ${site.highResImagery && site.highResImagery.length > 0 ? `
              <div class="grid grid-cols-2 gap-1.5">
                ${site.highResImagery.slice(0, 4).map(img => `
                  <div onclick="openImageryModal('${site.id}')" class="cursor-pointer group relative rounded border border-slate-700 overflow-hidden bg-slate-950 hover:border-cyan-500 transition">
                    <img src="assets/maps/Imagery/${img}" class="w-full h-16 object-cover group-hover:scale-105 transition duration-200" alt="${img}" onerror="this.onerror=null; this.src='base_map.jpg';">
                    <div class="absolute bottom-0 inset-x-0 bg-slate-950/90 py-0.5 px-1 text-[8px] font-mono text-cyan-300 truncate text-center">
                      ${img.replace(/^(Sector\\d+_[^_]+_|Chunk\\d+_[^_]+_|Ring\\d+_[^_]+_)/, '').replace(/\\.(png|jpg|jpeg)$/, '')}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <button onclick="openImageryModal('${site.id}')" class="btn-view-imagery w-full py-2 px-3 rounded-lg bg-gradient-to-r from-purple-800 to-indigo-800 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer">
              <i class="fa-solid fa-images text-sm"></i>
              <span>View High-Res Imagery Plates (${(site.highResImagery || []).length} Plates)</span>
            </button>
          </div>

          <!-- Geotechnical & Hydrostatic Telemetry Grid -->
          <div class="space-y-1.5 pt-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Geotechnical Telemetry</span>
            <div class="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px]">
              <div>
                <span class="text-slate-500 block text-[9px]">WGS84 COORDINATES</span>
                <span class="text-slate-200 font-bold">${site.lat.toFixed(4)}°, ${site.lng.toFixed(4)}°</span>
              </div>
              <div>
                <span class="text-slate-500 block text-[9px]">ORIGIN VECTOR</span>
                <span class="text-cyan-400 font-bold">${site.distance} mi &bull; ${site.bearing}</span>
              </div>
              <div>
                <span class="text-slate-500 block text-[9px]">NAVD88 COLLAR / BOTTOM</span>
                <span class="text-slate-300">${site.collarAsl} ft / ${site.bottomAsl} ft ASL</span>
              </div>
              <div>
                <span class="text-slate-500 block text-[9px]">HYDROSTATIC PSI</span>
                <span class="${site.hydrostaticPsi > 0 ? 'text-amber-400' : 'text-emerald-400'} font-bold">${site.hydrostaticPsi} PSI ${site.submerged ? '(SUBMERGED)' : '(DRY)'}</span>
              </div>
            </div>
          </div>

          <!-- Real-World Geology -->
          <div class="space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Real-World Lithology & Geology</span>
            <p class="text-slate-300 text-xs leading-relaxed bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">${site.geology || 'Geological formations documented in survey registry.'}</p>
          </div>

          <!-- Dedicated Multi-Scan Compare & Contrast Findings -->
          <div class="space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1">
              <i class="fa-solid fa-layer-group"></i> Multi-Scan Compare & Contrast Findings
            </span>
            <div class="text-slate-300 text-xs leading-relaxed bg-cyan-950/30 p-2.5 rounded-lg border border-cyan-800/60 space-y-1">
              <p>${site.multiScanFindings || 'Multi-scan comparison reveals distinctive bare-earth and historical features contrasting optical canopy.'}</p>
            </div>
          </div>

          <!-- Ground-Level Street View Button -->
          <div class="pt-2">
            <a href="${site.streetViewUrl}" target="_blank" class="streetview street-view flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition shadow-md shadow-blue-900/40">
              <i class="fa-solid fa-street-view text-base"></i>
              <span>🌐 Open Ground-Level Street View</span>
            </a>
          </div>
        `;
      } else {
        eraBadge.textContent = 'Post-Init Fractured System';
        eraBadge.className = 'px-2 py-0.5 rounded text-[10px] font-mono bg-rose-950 text-rose-300 border border-rose-800';

        container.innerHTML = `
          <!-- Title & Threat Level -->
          <div class="space-y-1.5 border-b border-slate-800 pb-3">
            <h3 class="text-sm font-bold text-rose-300 tracking-tight">${site.postName || site.name}</h3>
            ${privateDomainBanner}
            <div class="p-2 rounded-lg bg-slate-950 border border-amber-500/40 flex items-center justify-between gap-2">
              <div class="flex items-start gap-1.5 min-w-0">
                <i class="fa-solid fa-location-dot text-amber-400 mt-0.5 shrink-0"></i>
                <div class="min-w-0">
                  <span class="text-[8px] font-mono uppercase tracking-wider text-slate-400 block">PRE-INIT USA STREET ADDRESS</span>
                  <span class="text-xs font-mono font-bold text-amber-300 break-words">${site.streetAddress || '100 Belvidere Ave, Washington, NJ 07882'}</span>
                </div>
              </div>
              <button onclick="copyStreetAddress('${safeAddr}', this)" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono border border-slate-700 transition cursor-pointer shrink-0">
                <i class="fa-regular fa-copy"></i> Copy
              </button>
            </div>
            <div class="flex flex-wrap gap-1 text-[10px] pt-1">
              <span class="px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800 font-bold">${site.level || 'Danger Unknown'}</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${site.ring}</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">${site.category.replace('_', ' ')}</span>
            </div>
          </div>

          <!-- Faction & Threat Telemetry -->
          <div class="space-y-1.5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Controlling Entity & Threats</span>
            <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div>
                <span class="text-slate-500 block text-[9px] uppercase font-bold">Controlling Faction:</span>
                <span class="text-cyan-400 font-semibold">${site.faction || 'Neutral / Unaligned'}</span>
              </div>
              <div>
                <span class="text-slate-500 block text-[9px] uppercase font-bold">Apex Threat / Boss:</span>
                <span class="text-rose-400 font-bold">${site.boss || 'None Detected'}</span>
              </div>
            </div>
          </div>

          <!-- Monster Ecology -->
          <div class="space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Monster Ecology & Wandering Threats</span>
            <p class="text-slate-300 text-xs leading-relaxed bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">${site.monsterEcology || 'Standard fractured entity spawn profile.'}</p>
          </div>

          <!-- Harvestable Resources -->
          <div class="space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-amber-400">Harvestable Resources & Essences</span>
            <p class="text-slate-300 text-xs leading-relaxed bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">${site.harvestableResources || 'Arcane salvage, residual minerals, bio-luminescent matter.'}</p>
          </div>

          <!-- Signature Golem Grafts -->
          <div class="space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-purple-400">Signature Golem-Grafts & Equipment</span>
            <p class="text-slate-300 text-xs leading-relaxed bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">${site.golemGrafts || 'Biomechanical and crystalline kinetic components.'}</p>
          </div>

          <!-- Street View Cross-Reference -->
          <div class="pt-2">
            <a href="${site.streetViewUrl}" target="_blank" class="streetview street-view flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition">
              <i class="fa-solid fa-street-view text-blue-400"></i>
              <span>Cross-Reference Pre-Init Street View</span>
            </a>
          </div>
        `;
      }
    }
"""

    render_dossier_pattern = re.compile(
        r'(?:// =========================================================================\s*// 6\. 3-TIER EPISTEMIC DOSSIER.*?)?function renderDossier\(site\)\s*\{.*?\n    \}',
        re.DOTALL
    )
    html = render_dossier_pattern.sub(lambda m: dossier_js_replacement.strip(), html, count=1)

    # 7. Upgrade renderMarkers to include Private Domains badge & USA Street Address in tooltips, popups, and POI cards
    markers_js_replacement = """
    function setPopupTab(btn, targetPanelId) {
      const popup = btn.closest('.leaflet-epistemic-popup');
      if (!popup) return;
      popup.querySelectorAll('.popup-tab-content').forEach(p => p.classList.add('hidden'));
      const target = popup.querySelector(`#${targetPanelId}`);
      if (target) target.classList.remove('hidden');

      popup.querySelectorAll('.btn-epistemic-facts, .btn-epistemic-intel, .btn-epistemic-lore').forEach(b => {
        b.classList.remove('bg-emerald-950', 'bg-amber-950', 'bg-purple-950', 'border', 'border-emerald-800', 'border-amber-800', 'border-purple-800');
      });
      if (btn.classList.contains('btn-epistemic-facts')) {
        btn.classList.add('bg-emerald-950', 'border', 'border-emerald-800');
      } else if (btn.classList.contains('btn-epistemic-intel')) {
        btn.classList.add('bg-amber-950', 'border', 'border-amber-800');
      } else if (btn.classList.contains('btn-epistemic-lore')) {
        btn.classList.add('bg-purple-950', 'border', 'border-purple-800');
      }
    }

    function openImageryModal(siteId) {
      const site = RAW_LOCATIONS.find(s => s.id === siteId);
      if (!site) return;
      const modal = document.getElementById('imagery-modal');
      const title = document.getElementById('imagery-modal-title');
      const content = document.getElementById('imagery-modal-content');

      const displayName = currentEra === 'pre_init' ? site.preName : site.postName;
      title.textContent = `High-Resolution Reconnaissance Plates — ${displayName}`;

      const imgs = site.highResImagery || [];
      if (imgs.length === 0) {
        content.innerHTML = `<div class="p-8 text-center text-slate-400">No registered high-resolution plates for this location.</div>`;
      } else {
        content.innerHTML = `
          <div class="text-xs text-slate-400 font-mono mb-2 flex flex-wrap items-center justify-between gap-2">
            <span>📍 ${site.streetAddress || ''} &bull; ${site.lat.toFixed(4)}°, ${site.lng.toFixed(4)}° (${site.ring} &bull; Octant ${site.octant})</span>
            <span class="text-cyan-400 font-bold">${imgs.length} Plates Available</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${imgs.map(fn => `
              <div class="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden flex flex-col">
                <div class="p-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                  <span class="text-[11px] font-mono text-cyan-300 truncate font-semibold">${fn}</span>
                  <a href="assets/maps/Imagery/${fn}" target="_blank" class="text-[10px] text-cyan-400 hover:underline flex items-center gap-1 font-mono">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> Full Resolution
                  </a>
                </div>
                <div class="p-2 flex-1 flex items-center justify-center bg-black/40 min-h-[200px]">
                  <a href="assets/maps/Imagery/${fn}" target="_blank" class="block w-full">
                    <img src="assets/maps/Imagery/${fn}" class="w-full max-h-[280px] object-contain rounded hover:scale-102 transition duration-200" alt="${fn}" onerror="this.onerror=null; this.src='base_map.jpg';">
                  </a>
                </div>
                <div class="p-1.5 bg-slate-950 text-[10px] font-mono text-slate-400 flex items-center justify-between border-t border-slate-800/80">
                  <span>Standard Public WMS / Ortho / 3DEP LiDAR</span>
                  <span class="text-emerald-400">Verified Plate</span>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }
      modal.classList.remove('hidden');
    }

    function closeImageryModal() {
      const modal = document.getElementById('imagery-modal');
      if (modal) modal.classList.add('hidden');
    }

    function renderMarkers() {
      // Clear existing markers
      markersMap.forEach(m => map.removeLayer(m));
      markersMap.clear();

      if (typeof renderPrivateDomainsVectors === 'function') {
        renderPrivateDomainsVectors();
      }

      const visibleSites = getFilteredSites();
      const poiListContainer = document.getElementById('poi-list-container');
      poiListContainer.innerHTML = '';

      visibleSites.forEach(site => {
        const displayName = currentEra === 'pre_init' ? site.preName : site.postName;
        const addr = site.streetAddress || 'Washington Borough Hub, Warren County, NJ 07882';
        const pdBadge = site.privateDomain ? `<br><span class="text-[10px] text-amber-400 font-mono font-bold">🏛️ Layer: Private Domains (${site.privateDomainType})</span>` : '';

        // Leaflet marker
        const marker = L.marker([site.lat, site.lng], {
          icon: getMarkerIcon(site),
          title: `${displayName} — ${addr}`
        });

        marker.bindTooltip(`<strong>${displayName}</strong><br><span class="text-[10px] text-amber-300 font-mono">📍 ${addr}</span>${pdBadge}<br><span class="text-[10px] text-slate-300 font-mono">${site.ring} &bull; ${site.distance} mi ${site.bearing}</span>`, {
          direction: 'top',
          offset: [0, -12]
        });

        // 3-Tier Epistemic Popup with Street Address & Private Domain Layer Badge
        const popupHtml = `
          <div class="leaflet-epistemic-popup p-3 space-y-2 text-xs font-sans max-w-[330px]">
            <div class="border-b border-slate-700 pb-1.5 space-y-0.5">
              <div class="font-bold text-sm text-cyan-300 truncate">${displayName}</div>
              ${site.privateDomain ? `<div class="text-[10px] text-amber-300 font-mono font-bold bg-amber-950/60 border border-amber-600/50 px-1.5 py-0.5 rounded">🏛️ Private Domains Layer: ${site.privateDomainType}</div>` : ''}
              <div class="text-[10px] text-amber-300 font-mono flex items-center gap-1"><i class="fa-solid fa-location-dot shrink-0"></i> <span>${addr}</span></div>
              <div class="text-[10px] text-slate-400 font-mono">${site.ring} &bull; ${site.distance} mi ${site.bearing} &bull; Octant ${site.octant}</div>
            </div>
            
            <!-- Epistemic Tab Bar inside Popup -->
            <div class="grid grid-cols-3 gap-1 p-0.5 bg-slate-950 rounded border border-slate-800 text-[9px] font-bold text-center">
              <button class="tab-btn-facts btn-epistemic-facts px-1 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 transition" onclick="setPopupTab(this, 'popup-facts-${site.id}')">1. Facts</button>
              <button class="tab-btn-intel btn-epistemic-intel px-1 py-0.5 rounded text-amber-300 hover:bg-amber-950/50 transition" onclick="setPopupTab(this, 'popup-intel-${site.id}')">2. Intel</button>
              <button class="tab-btn-lore btn-epistemic-lore px-1 py-0.5 rounded text-purple-300 hover:bg-purple-950/50 transition" onclick="setPopupTab(this, 'popup-lore-${site.id}')">3. Lore</button>
            </div>

            <div id="popup-facts-${site.id}" class="popup-tab-content text-[11px] text-slate-300 leading-snug max-h-28 overflow-y-auto">
              <strong class="text-emerald-400 text-[10px] block mb-0.5">SECTION I: VERIFIED PRIMARY-SOURCE FACTS</strong>
              ${(site.verifiedFacts || site.preHistory || '').replace(/-\\s*\\*\\*/g, '• **')}
            </div>
            <div id="popup-intel-${site.id}" class="popup-tab-content text-[11px] text-slate-300 leading-snug max-h-28 overflow-y-auto hidden">
              <strong class="text-amber-400 text-[10px] block mb-0.5">SECTION II: REPUTABLE YET UNVERIFIED SOURCES</strong>
              ${(site.unverifiedIntel || 'Corroborated technical memoirs and defense trade reports.').replace(/-\\s*\\*\\*/g, '• **')}
            </div>
            <div id="popup-lore-${site.id}" class="popup-tab-content text-[11px] text-slate-300 leading-snug max-h-28 overflow-y-auto hidden">
              <strong class="text-purple-400 text-[10px] block mb-0.5">SECTION III: RUMORS, HEARSAY & URBAN LEGENDS (KERNEL OF TRUTH)</strong>
              <p><em>Lore:</em> ${site.urbanLegend || 'Regional exploration lore and rumors.'}</p>
              <p class="text-cyan-300 mt-1"><em>Kernel:</em> ${site.truthKernel || 'Documented historical operations.'}</p>
            </div>

            <!-- Action Buttons -->
            <div class="flex items-center gap-1.5 pt-1.5 border-t border-slate-800">
              <button onclick="selectSite('${site.id}'); openDossier();" class="flex-1 py-1 px-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[10px] text-center transition cursor-pointer">
                <i class="fa-solid fa-microscope mr-1"></i> Full Dossier
              </button>
              <button onclick="openImageryModal('${site.id}')" class="btn-view-imagery py-1 px-2 rounded bg-purple-700 hover:bg-purple-600 text-white font-bold text-[10px] text-center transition cursor-pointer" title="View High-Res Imagery Plates">
                <i class="fa-solid fa-image"></i> Plates
              </button>
              <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}" target="_blank" class="py-1 px-2 rounded bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-700 text-[10px] text-center transition" title="Google Maps Directions to Street Address">
                <i class="fa-solid fa-diamond-turn-right"></i>
              </a>
              <a href="${site.streetViewUrl}" target="_blank" class="py-1 px-2 rounded bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 text-[10px] text-center transition" title="Open Street View">
                <i class="fa-solid fa-street-view"></i>
              </a>
            </div>
          </div>
        `;
        marker.bindPopup(popupHtml, { maxWidth: 335 });

        marker.on('click', () => {
          selectSite(site.id);
        });

        marker.addTo(map);
        markersMap.set(site.id, marker);

        // POI Card in Left Sidebar with Street Address & Private Domain Badge
        const card = document.createElement('div');
        card.id = `poi-card-${site.id}`;
        card.className = `p-2.5 rounded-lg border ${site.privateDomain ? 'border-amber-700/50' : 'border-slate-800'} bg-slate-950/70 hover:bg-slate-800/80 cursor-pointer transition flex flex-col gap-1 ${selectedSiteId === site.id ? 'border-cyan-500 bg-slate-800/90 shadow-md shadow-cyan-950' : ''}`;
        card.onclick = () => selectSite(site.id);

        card.innerHTML = `
          <div class="flex items-center justify-between text-[10px] gap-1">
            <span class="font-bold text-slate-200 truncate flex-1">${displayName}</span>
            ${site.privateDomain ? `<span class="px-1.5 py-0.2 rounded font-mono text-[8.5px] bg-amber-950 text-amber-300 border border-amber-600/60 shrink-0">${site.privateDomainType}</span>` : ''}
            <span class="px-1.5 py-0.2 rounded font-mono text-[9px] shrink-0 ${site.category === 'safe_zone' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : site.category === 'mine' ? 'bg-amber-950 text-amber-300 border border-amber-800' : site.category === 'dungeon' ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-sky-950 text-sky-300 border border-sky-800'}">
              ${site.category.replace('_', ' ')}
            </span>
          </div>
          <div class="text-[10px] text-amber-300/90 font-mono truncate flex items-center gap-1" title="${addr}">
            <i class="fa-solid fa-location-dot text-[9px] text-amber-400 shrink-0"></i>
            <span class="truncate">${addr}</span>
          </div>
          <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>${site.ring} &bull; Octant ${site.octant}</span>
            <span class="text-cyan-400 font-bold">${site.distance} mi &bull; ${site.bearing}</span>
          </div>
        `;
        poiListContainer.appendChild(card);
      });

      // Update counters
      document.getElementById('visible-count').textContent = visibleSites.length;
    }
"""

    render_markers_pattern = re.compile(
        r'(?:function setPopupTab.*?)?function renderMarkers\(\)\s*\{.*?\n    \}',
        re.DOTALL
    )
    html = render_markers_pattern.sub(lambda m: markers_js_replacement.strip(), html, count=1)

    # 8. Update getFilteredSites & resetAllFilters to support Private Domains layer toggle and sub-type filter
    filtered_sites_replacement = """
    function getFilteredSites() {
      return RAW_LOCATIONS.filter(site => {
        // If 'Private Domains' checkbox is unchecked, hide Private Domain sites
        if (!showPrivateDomainsLayer && site.privateDomain) {
          return false;
        }

        // Private Domains sub-type filter
        if (filterPrivateDomain !== 'all') {
          if (!site.privateDomain) return false;
          if (filterPrivateDomain !== 'only_private' && site.privateDomainType !== filterPrivateDomain) {
            return false;
          }
        }

        // Origin filter
        if (filterOrigin !== 'all') {
          if (filterOrigin === 'sector1_3d') {
            if (site.origin !== 'sector1_poi' && site.origin !== 'warren_subsurface') return false;
          } else if (filterOrigin === 'private_domains') {
            if (!site.privateDomain) return false;
          } else {
            if (site.origin !== filterOrigin) return false;
          }
        }

        // Ring filter (0 through 5)
        if (filterRing !== 'all') {
          const rNum = parseInt(filterRing, 10);
          if (site.ringNum !== rNum) return false;
        }

        // Pass filter
        if (filterPass !== 'all' && site.pass !== filterPass) {
          return false;
        }

        // Vertical datum filter
        if (filterDatum !== 'all' && site.verticalDatum !== filterDatum) {
          return false;
        }

        // Category filter
        if (filterCategory !== 'all' && site.category !== filterCategory) {
          return false;
        }

        // Sector filter
        if (filterSector !== 'all' && site.sector !== filterSector) {
          return false;
        }

        // Search text query across all fields including USA Street Address, Private Domain type, and epistemic tiers
        if (searchQuery.trim().length > 0) {
          const q = searchQuery.toLowerCase();
          const matchName = site.name && site.name.toLowerCase().includes(q);
          const matchPre = site.preName && site.preName.toLowerCase().includes(q);
          const matchPost = site.postName && site.postName.toLowerCase().includes(q);
          const matchId = site.id && site.id.toLowerCase().includes(q);
          const matchAddr = site.streetAddress && site.streetAddress.toLowerCase().includes(q);
          const matchPdType = site.privateDomainType && site.privateDomainType.toLowerCase().includes(q);
          const matchPdStatus = site.privateAccessStatus && site.privateAccessStatus.toLowerCase().includes(q);
          const matchLayer = site.layer && site.layer.toLowerCase().includes(q);
          const matchGeol = site.geology && site.geology.toLowerCase().includes(q);
          const matchHist = (site.verifiedFacts && site.verifiedFacts.toLowerCase().includes(q)) || (site.preHistory && site.preHistory.toLowerCase().includes(q));
          const matchIntel = site.unverifiedIntel && site.unverifiedIntel.toLowerCase().includes(q);
          const matchLore = site.urbanLegend && site.urbanLegend.toLowerCase().includes(q);
          const matchKernel = site.truthKernel && site.truthKernel.toLowerCase().includes(q);
          const matchFaction = site.faction && site.faction.toLowerCase().includes(q);
          const matchBoss = site.boss && site.boss.toLowerCase().includes(q);
          if (!matchName && !matchPre && !matchPost && !matchId && !matchAddr && !matchPdType && !matchPdStatus && !matchLayer && !matchGeol && !matchHist && !matchIntel && !matchLore && !matchKernel && !matchFaction && !matchBoss) {
            return false;
          }
        }

        return true;
      });
    }
"""
    filtered_sites_pattern = re.compile(r'function getFilteredSites\(\)\s*\{.*?\n    \}', re.DOTALL)
    html = filtered_sites_pattern.sub(lambda m: filtered_sites_replacement.strip(), html, count=1)

    # Also update resetAllFilters() to reset filterPrivateDomain and showPrivateDomainsLayer
    old_reset = re.search(r'function resetAllFilters\(\)\s*\{.*?\n    \}', html, re.DOTALL)
    new_reset = """function resetAllFilters() {
      filterOrigin = 'all';
      filterRing = 'all';
      filterPass = 'all';
      filterDatum = 'all';
      filterCategory = 'all';
      filterSector = 'all';
      filterPrivateDomain = 'all';
      showPrivateDomainsLayer = true;
      searchQuery = '';
      document.getElementById('search-input').value = '';
      const pdCb = document.getElementById('toggle-private-domains-layer');
      if (pdCb) pdCb.checked = true;
      if (!map.hasLayer(privateDomainsVectorLayer)) map.addLayer(privateDomainsVectorLayer);

      document.querySelectorAll('.ring-btn, .pass-btn, .datum-btn, .cat-btn, .sector-btn, .origin-btn, .pd-btn').forEach(btn => {
        if (btn.dataset.ring === 'all' || btn.dataset.pass === 'all' || btn.dataset.datum === 'all' || btn.dataset.cat === 'all' || btn.dataset.sector === 'all' || btn.dataset.origin === 'all' || btn.dataset.pd === 'all') {
          btn.classList.add('bg-cyan-600', 'text-white');
          btn.classList.remove('bg-slate-950', 'bg-amber-600');
        } else {
          btn.classList.remove('bg-cyan-600', 'bg-amber-600', 'text-white');
          btn.classList.add('bg-slate-950');
        }
      });
      renderPrivateDomainsVectors();
      renderMarkers();
    }"""
    if old_reset:
        html = html.replace(old_reset.group(0), new_reset)

    with open(map_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Updated {map_path} successfully with 'Private Domains' layer!")


def upgrade_new_168_map():
    print("=== UPGRADING SAO_100Mile_New_Locations_Interactive_GIS_Map.html WITH 'PRIVATE DOMAINS' LAYER ===")
    map_path = "SAO_100Mile_New_Locations_Interactive_GIS_Map.html"
    if not os.path.exists(map_path):
        return
    with open(map_path, "r", encoding="utf-8") as f:
        html = f.read()

    master_sites_by_id = {s["id"]: s for s in generate_master_sites()}

    # Load its embedded JSON, inject streetAddress & Private Domain fields, and ensure the 15 new Private Domain sites are included
    s_start = html.find('<script id="locations-data" type="application/json">')
    if s_start != -1:
        json_start = s_start + len('<script id="locations-data" type="application/json">')
        s_end = html.find('</script>', json_start)
        raw_json = html[json_start:s_end].strip()
        locs = json.loads(raw_json)
        existing_ids = set()
        for loc in locs:
            lid = loc["id"]
            existing_ids.add(lid)
            loc["streetAddress"] = get_site_street_address(lid, loc.get("name", ""), loc.get("lat", 0), loc.get("lng", 0))
            if lid in PRIVATE_DOMAIN_SITES_METADATA:
                pd_meta = PRIVATE_DOMAIN_SITES_METADATA[lid]
                loc["privateDomain"] = True
                loc["privateDomainType"] = pd_meta["privateDomainType"]
                loc["privateAccessStatus"] = pd_meta["privateAccessStatus"]
                loc["layer"] = "Private Domains"
            else:
                loc["privateDomain"] = bool(loc.get("privateDomain", False))
                loc["privateDomainType"] = loc.get("privateDomainType", "")
                loc["privateAccessStatus"] = loc.get("privateAccessStatus", "Public / Standard Declassified Jurisdiction")
                loc["layer"] = "Private Domains" if loc["privateDomain"] else loc.get("verticalDatum", "surface")

        # Also add the 15 new dedicated Private Domain sites if not already in locs
        for extra in EXTRA_CLASSIFIED_SITES:
            if extra.get("origin") == "private_domains" and extra["id"] not in existing_ids:
                if extra["id"] in master_sites_by_id:
                    locs.append(master_sites_by_id[extra["id"]])

        new_json_str = json.dumps(locs, ensure_ascii=False)
        html = html[:s_start] + '<script id="locations-data" type="application/json">\n' + new_json_str + '\n  </script>' + html[s_end + len('</script>'):]

    # Inject 'Private Domains' Layer control box in Left Sidebar of 168 map if not already there
    if 'id="private-domains-168-box"' not in html:
        pd_168_box = """
        <!-- Dedicated 'Private Domains' Separate Map Layer -->
        <div class="p-2 rounded-lg bg-amber-950/30 border border-amber-500/50 space-y-1" id="private-domains-168-box">
          <div class="flex items-center justify-between">
            <label class="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-amber-300">
              <input type="checkbox" id="toggle-168-private-domains" checked onchange="window.show168PrivateDomains = this.checked; renderMarkers();" class="accent-amber-500 cursor-pointer w-3.5 h-3.5">
              <span>🏛️ 'Private Domains' Layer</span>
            </label>
            <button onclick="document.getElementById('search-input').value='Private Domains'; onSearchInput('Private Domains');" class="px-1.5 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-mono text-[9px] cursor-pointer">Isolate Layer</button>
          </div>
          <div class="text-[9.5px] text-slate-300">Railways, Roads, Complexes &amp; Buildings</div>
        </div>
"""
        html = html.replace('<!-- Concentric Ring Filter -->', pd_168_box + '\n        <!-- Concentric Ring Filter -->')

    if "matchLayer" not in html:
        html = html.replace(
            "const matchAddr = site.streetAddress && site.streetAddress.toLowerCase().includes(q);",
            "const matchAddr = site.streetAddress && site.streetAddress.toLowerCase().includes(q);\n          const matchLayer = (site.layer && site.layer.toLowerCase().includes(q)) || (site.privateDomainType && site.privateDomainType.toLowerCase().includes(q));"
        )
        html = html.replace(
            "if (!matchName && !matchPre && !matchPost && !matchId && !matchAddr",
            "if (window.show168PrivateDomains === false && site.privateDomain) return false;\n        if (!matchName && !matchPre && !matchPost && !matchId && !matchAddr && !matchLayer"
        )

    with open(map_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Updated {map_path} successfully!")


def upgrade_index_html():
    print("=== UPGRADING INDEX.HTML & SECTOR1_25MILE_INTERACTIVE_MAP.HTML WITH 'PRIVATE DOMAINS' LAYER ===")
    sites = generate_master_sites()
    sites_json_str = json.dumps(sites, ensure_ascii=False)

    index_path = "index.html"
    with open(index_path, "r", encoding="utf-8") as f:
        html = f.read()

    # 1. Inject CSS for .dot-private and .icon-private if not present
    if ".dot-private" not in html:
        html = html.replace(
            ".dot-elevated { background: #b5179e; box-shadow: 0 0 6px #b5179e; }",
            ".dot-elevated { background: #b5179e; box-shadow: 0 0 6px #b5179e; }\n    .dot-private { background: #f59e0b; box-shadow: 0 0 8px #f59e0b; }"
        )
    if ".icon-private" not in html:
        html = html.replace(
            ".icon-elevated { background: radial-gradient(circle, #e056fd, #6807f9); }",
            ".icon-elevated { background: radial-gradient(circle, #e056fd, #6807f9); }\n    .icon-private { background: radial-gradient(circle, #fbbf24, #b45309); border-color: #fef08a; }"
        )

    # 2. Add 'Private Domains' quick button in #map-dock-bar if not present
    if 'id="dock-private-domains-toggle"' not in html:
        dock_pd_btn = """    <button class="dock-btn" id="dock-private-domains-toggle" onclick="toggleIndexPrivateDomainsQuick()" style="border-color:#f59e0b; color:#fbbf24;" title="Toggle 'Private Domains' Layer (Private Railways, Roads, Complexes, Buildings)">
      <i class="fa-solid fa-train-subway" style="color:#f59e0b;"></i> <span>Private Domains</span>
    </button>\n"""
        html = html.replace(
            '<button class="dock-btn" onclick="openDrawer(\'hud-search\')">',
            dock_pd_btn + '    <button class="dock-btn" onclick="openDrawer(\'hud-search\')">'
        )

    # 3. Add 'Private Domains' checkbox in #acc-layers if not present
    if 'id="toggle-private-domains"' not in html:
        pd_layer_toggle_html = """          <div class="layer-toggle">
            <label><input type="checkbox" id="toggle-elevated" checked> <span class="badge-dot dot-elevated"></span> Elevated Layer</label>
            <span style="font-size: 11px; color:#f72585;">Viaducts / Peaks</span>
          </div>
          <div class="layer-toggle" style="border-color:#f59e0b; background:rgba(245, 158, 11, 0.12);">
            <label><input type="checkbox" id="toggle-private-domains" checked> <span class="badge-dot dot-private"></span> Private Domains</label>
            <span style="font-size: 10.5px; color:#fbbf24; font-weight:700;">Railways / Roads / Complexes / Estates</span>
          </div>"""
        html = re.sub(
            r'<div class="layer-toggle">\s*<label><input type="checkbox" id="toggle-elevated" checked>.*?Viaducts / Peaks</span>\s*</div>',
            pd_layer_toggle_html,
            html,
            count=1,
            flags=re.DOTALL
        )

    # 3b. Add Private Domains Jump Bookmarks in #acc-jumps if not present
    if "Tranquillity Estate & Private Rail" not in html:
        pd_jumps_html = """          <button class="jump-btn" style="border-color:#f59e0b; color:#fde68a;" onclick="jumpToAndClose(40.9165, -74.8125, 15)">🏛️ Private Domain: Tranquillity Estate & Rail Spur</button>
          <button class="jump-btn" style="border-color:#f59e0b; color:#fde68a;" onclick="jumpToAndClose(40.8615, -74.8260, 16)">🚂 Private Domain: Mars Wrigley Private Rail Complex</button>
          <button class="jump-btn" style="border-color:#f59e0b; color:#fde68a;" onclick="jumpToAndClose(40.6965, -75.1745, 15)">🏭 Private Domain: Ingersoll-Rand 15-Mi Foundry Rail</button>
          <button class="jump-btn" style="border-color:#f59e0b; color:#fde68a;" onclick="jumpToAndClose(40.5495, -74.6240, 14)">🛣️ Private Domain: Duke Farms 18-Mi Private Roads</button>
          <button class="jump-btn" onclick="jumpToAndClose(40.7584, -74.9793, 10)">🔄 Reset to 25-Mile Overview</button>"""
        html = html.replace(
            '<button class="jump-btn" onclick="jumpToAndClose(40.7584, -74.9793, 10)">🔄 Reset to 25-Mile Overview</button>',
            pd_jumps_html
        )

    # 3c. Update site count text in #acc-maps link
    html = re.sub(
        r'🌐 100-Mile Merged Master Map \(\d+ Sites\)',
        f'🌐 100-Mile Merged Master Map ({len(sites)} Sites)',
        html
    )

    # 4. Inject or update locations-data in index.html
    open_tag = '<script id="locations-data" type="application/json">\n'
    close_tag = '\n  </script>'
    idx_script_block = f'{open_tag}{sites_json_str}{close_tag}'
    if 'id="locations-data"' in html:
        s_start = html.find('<script id="locations-data" type="application/json">')
        s_end = html.find('</script>', s_start) + len('</script>')
        html = html[:s_start] + idx_script_block + html[s_end:]
    else:
        script_block = f'\n  <!-- RAW EMBEDDED LOCATIONS DATASET ({len(sites)} DECLASSIFIED SITES) -->\n  {idx_script_block}\n'
        html = html.replace("</body>", script_block + "</body>")

    # 5. Inject "address" into each item of POIS AND inject "private_domains": SECTOR1_PRIVATE_DOMAINS_POIS
    pois_m = re.search(r'const POIS = (\{.*?\n\});', html, re.DOTALL)
    if pois_m:
        pois_obj = json.loads(pois_m.group(1))
        for cat, items in pois_obj.items():
            if cat == "private_domains":
                continue
            for item in items:
                pid = item.get("id", "")
                item["address"] = SECTOR1_POI_ADDRESSES.get(
                    pid,
                    get_site_street_address(f"s1_{pid}", item.get("name", ""), item.get("lat", 40.7584), item.get("lon", -74.9793))
                )
        pois_obj["private_domains"] = SECTOR1_PRIVATE_DOMAINS_POIS
        new_pois_str = "const POIS = " + json.dumps(pois_obj, indent=2) + ";"
        html = html[:pois_m.start()] + new_pois_str + html[pois_m.end():]

    # 6. Wire up groupPrivateDomains markers, vector overlays, and checkbox toggle in index.html
    if "groupPrivateDomains" not in html:
        html = html.replace(
            "const groupElevated = L.layerGroup().addTo(map);",
            "const groupElevated = L.layerGroup().addTo(map);\n    const groupPrivateDomains = L.layerGroup().addTo(map);"
        )

        private_domains_layer_js = """    addLayerMarkers(POIS.elevated, groupElevated, 'icon-elevated', 'Elevated Layer');
    addLayerMarkers(POIS.private_domains || [], groupPrivateDomains, 'icon-private', 'Private Domains');

    // Render Interactive Vector Corridors & Perimeters on the 'Private Domains' Layer
    const INDEX_PRIVATE_VECTORS = [
      {
        name: "Tranquillity Estate Private L&HR Railway Spur & 20-Mi Carriage Road Network",
        type: "Private Railway & Estate Roads",
        color: "#f59e0b",
        dash: "8, 5",
        coords: [[40.9310, -74.8280], [40.9225, -74.8190], [40.9165, -74.8125], [40.9040, -74.8050], [40.8920, -74.7980]]
      },
      {
        name: "Mars Wrigley Private Industrial Freight Railway Siding (Hackettstown)",
        type: "Private Industrial Railway",
        color: "#fbbf24",
        dash: "6, 4",
        coords: [[40.8540, -74.8325], [40.8585, -74.8290], [40.8615, -74.8260], [40.8645, -74.8235]]
      },
      {
        name: "Ingersoll-Rand 200-Acre Private Foundry & 15-Mile Internal Railway Loop",
        type: "Private Foundry Complex & Railway",
        color: "#f59e0b",
        dash: "6, 4",
        coords: [[40.6920, -75.1840], [40.6965, -75.1745], [40.7010, -75.1660], [40.6950, -75.1640], [40.6920, -75.1840]]
      },
      {
        name: "Blair Academy 463-Acre Private Campus Road Loop & Steam Tunnel Grid",
        type: "Private Complex & Roads",
        color: "#38bdf8",
        dash: "5, 5",
        coords: [[40.9890, -74.9620], [40.9890, -74.9520], [40.9810, -74.9520], [40.9810, -74.9620], [40.9890, -74.9620]]
      },
      {
        name: "Duke Farms 2,740-Acre Walled Private Domain & 18-Mile Private Road Grid",
        type: "Private Road Network & Tunnels",
        color: "#34d399",
        dash: "5, 5",
        coords: [[40.5580, -74.6380], [40.5580, -74.6090], [40.5390, -74.6090], [40.5390, -74.6380], [40.5580, -74.6380]]
      },
      {
        name: "PB&NE 60-Mile Private Plant Railway & Saucon Slag Haulage Line (Bethlehem Steel)",
        type: "Private Captive Plant Railroad",
        color: "#f59e0b",
        dash: "8, 4",
        coords: [[40.6145, -75.3720], [40.6140, -75.3670], [40.6115, -75.3420], [40.6090, -75.3150]]
      },
      {
        name: "Florham Vanderbilt-Twombly Private DL&W Railway Spur & 1,800-Ft Steam Tunnel",
        type: "Private Estate Railway & Tunnel",
        color: "#fbbf24",
        dash: "6, 4",
        coords: [[40.7685, -74.4210], [40.7720, -74.4265], [40.7755, -74.4320], [40.7795, -74.4360]]
      }
    ];

    INDEX_PRIVATE_VECTORS.forEach(v => {
      L.polyline(v.coords, {
        color: v.color,
        weight: 3.5,
        opacity: 0.9,
        dashArray: v.dash
      }).bindPopup(`
        <div class="popup-wrapper">
          <div class="popup-header-row"><div class="popup-title">🏛️ ${v.name}</div></div>
          <div class="popup-meta" style="color:#fbbf24; font-weight:700;">Layer: Private Domains • ${v.type}</div>
          <div class="popup-desc">Interactive vector corridor rendered under the dedicated <strong>Private Domains</strong> layer. Toggle on/off in Controls &amp; Layers.</div>
        </div>
      `).addTo(groupPrivateDomains);
    });"""

        html = html.replace(
            "addLayerMarkers(POIS.elevated, groupElevated, 'icon-elevated', 'Elevated Layer');",
            private_domains_layer_js
        )

        toggle_pd_js = """    document.getElementById('toggle-elevated').addEventListener('change', e => {
      e.target.checked ? map.addLayer(groupElevated) : map.removeLayer(groupElevated);
    });
    const pdCheckbox = document.getElementById('toggle-private-domains');
    if (pdCheckbox) {
      pdCheckbox.addEventListener('change', e => {
        e.target.checked ? map.addLayer(groupPrivateDomains) : map.removeLayer(groupPrivateDomains);
      });
    }
    function toggleIndexPrivateDomainsQuick() {
      const cb = document.getElementById('toggle-private-domains');
      if (!cb) return;
      cb.checked = !cb.checked;
      if (cb.checked) {
        map.addLayer(groupPrivateDomains);
      } else {
        map.removeLayer(groupPrivateDomains);
      }
    }"""
        html = re.sub(
            r"document\.getElementById\('toggle-elevated'\)\.addEventListener\('change',\s*e\s*=>\s*\{\s*e\.target\.checked\s*\?\s*map\.addLayer\(groupElevated\)\s*:\s*map\.removeLayer\(groupElevated\);\s*\}\);",
            toggle_pd_js,
            html,
            count=1
        )

    # 7. Update renderSearchResults, filterPoiSearch, and geocodeAddress in index.html
    old_search_js = re.search(
        r'// --- SEARCH PLACES(?:, \d+ DECLASSIFIED SITES)? & (?:NOMINATIM|USA STREET ADDRESS) GEOCODING ---.*?window\.addEventListener\(\'DOMContentLoaded\'[^\n]+\n\s*\}\);',
        html,
        re.DOTALL
    )
    new_search_js = """// --- SEARCH PLACES, 292 DECLASSIFIED SITES & USA STREET ADDRESS GEOCODING ---
    const allPoiList = [];
    Object.keys(POIS).forEach(cat => {
      POIS[cat].forEach(item => {
        allPoiList.push({
          ...item,
          category: cat === 'private_domains' ? 'Private Domains' : cat
        });
      });
    });

    // Also merge all 292 Declassified Master Sites so every single site, Private Domain & USA street address is searchable
    try {
      const masterDataEl = document.getElementById('locations-data');
      if (masterDataEl) {
        const masterSites = JSON.parse(masterDataEl.textContent);
        masterSites.forEach(ms => {
          const exists = allPoiList.some(p => Math.abs(p.lat - ms.lat) < 0.0005 && Math.abs(p.lon - ms.lng) < 0.0005);
          if (!exists) {
            allPoiList.push({
              id: ms.id,
              name: ms.name,
              lat: ms.lat,
              lon: ms.lng,
              address: ms.streetAddress || '',
              type: ms.privateDomain ? `Private Domains (${ms.privateDomainType}) • ${ms.ring}` : `${ms.ring} • Octant ${ms.octant}`,
              desc: ms.verifiedFacts || '',
              category: ms.privateDomain ? 'Private Domains' : (ms.verticalDatum || 'surface')
            });
          }
        });
      }
    } catch (e) {
      console.warn('Master locations parse notice:', e);
    }

    function renderSearchResults(items) {
      const container = document.getElementById('search-results-container');
      const label = document.getElementById('search-count-label');
      label.innerText = `${items.length} Sites Matched (Search Name, 'Private Domains', Street Address, or ZIP)`;
      if (items.length === 0) {
        container.innerHTML = '<div style="padding:16px; color:#94a3b8; text-align:center;">No local site matched. Click <strong>"📍 Search Address"</strong> above to geocode any USA street address.</div>';
        return;
      }
      container.innerHTML = items.slice(0, 60).map(p => `
        <div class="search-item" onclick="selectPoiResult(${p.lat}, ${p.lon}, '${p.id}', '${(p.name || '').replace(/'/g, "\\'")}', '${(p.address || '').replace(/'/g, "\\'")}')">
          <div class="search-item-title">${p.name}</div>
          <div style="font-size:11px; color:#fbbf24; font-family:monospace; margin-top:2px;">📍 ${p.address || 'Washington, NJ 07882'}</div>
          <div class="search-item-meta">
            <span>${p.type || p.category}</span>
            <span style="font-family:monospace; color:#38bdf8;">${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}</span>
          </div>
        </div>
      `).join('');
    }

    function filterPoiSearch(query) {
      const q = (query || '').toLowerCase().trim();
      if (!q) {
        renderSearchResults(allPoiList.slice(0, 30));
        return;
      }
      const filtered = allPoiList.filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.address && p.address.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.desc && p.desc.toLowerCase().includes(q)) ||
        (p.type && p.type.toLowerCase().includes(q)) ||
        (p.depth && p.depth.toLowerCase().includes(q))
      );
      renderSearchResults(filtered);
    }

    function selectPoiResult(lat, lon, id, name, address) {
      jumpTo(lat, lon, 16);
      closeAllDrawers();
      setTimeout(() => {
        let foundPopup = false;
        map.eachLayer(layer => {
          if (layer.getPopup && layer.getLatLng) {
            const ll = layer.getLatLng();
            if (Math.abs(ll.lat - lat) < 0.0005 && Math.abs(ll.lng - lon) < 0.0005) {
              layer.openPopup();
              foundPopup = true;
            }
          }
        });
        if (!foundPopup && name) {
          jumpToAndPin(lat, lon, `${name} — ${address || ''}`);
        }
      }, 700);
    }

    async function geocodeAddress(query) {
      const q = (query || '').trim();
      if (!q) return;
      const container = document.getElementById('search-results-container');
      container.innerHTML = '<div style="padding:16px; color:#38bdf8; text-align:center;"><i class="fa-solid fa-spinner fa-spin"></i> Locating USA Street Address via OpenStreetMap...</div>';
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&addressdetails=1&q=${encodeURIComponent(q)}&limit=6`;
        const res = await fetch(url, { headers: { 'Accept-Language': 'en-US,en' } });
        const data = await res.json();
        if (!data || data.length === 0) {
          container.innerHTML = '<div style="padding:16px; color:#f87171; text-align:center;">USA Street Address not found. Try including City, State, or 5-digit ZIP Code (e.g. "100 Belvidere Ave, Washington, NJ 07882").</div>';
          return;
        }
        container.innerHTML = data.map(item => `
          <div class="search-item" onclick="jumpToAndPin(${item.lat}, ${item.lon}, '${item.display_name.replace(/'/g, "\\'")}')">
            <div class="search-item-title"><i class="fa-solid fa-location-dot" style="color:#f59e0b"></i> ${item.display_name.split(',')[0]}</div>
            <div class="search-item-meta">
              <span style="font-size:10px; color:#cbd5e1;">📍 ${item.display_name}</span>
            </div>
          </div>
        `).join('');
        jumpToAndPin(parseFloat(data[0].lat), parseFloat(data[0].lon), data[0].display_name);
      } catch (err) {
        container.innerHTML = `<div style="padding:16px; color:#f87171; text-align:center;">Geocoding error: ${err.message}</div>`;
      }
    }

    let addressSearchMarker = null;
    function jumpToAndPin(lat, lon, title) {
      jumpTo(lat, lon, 16);
      closeAllDrawers();
      if (addressSearchMarker) map.removeLayer(addressSearchMarker);
      addressSearchMarker = L.marker([lat, lon], {
        icon: L.divIcon({
          className: 'custom-icon',
          html: '<span style="font-size:14px;">📍</span>',
          iconSize: [28, 28]
        })
      }).addTo(map).bindPopup(`
        <div class="popup-wrapper">
          <div class="popup-header-row"><div class="popup-title">📍 Verified USA Address</div></div>
          <div class="popup-meta" style="color:#fbbf24; font-family:monospace; margin-top:4px;">${title}</div>
          <div class="popup-meta"><strong>WGS84 Coordinates:</strong> ${parseFloat(lat).toFixed(4)}° N, ${parseFloat(lon).toFixed(4)}° W</div>
          <a class="streetview-btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(title)}" target="_blank" style="margin-top:6px; display:block; text-align:center;">🗺️ Open in Google Maps</a>
        </div>
      `).openPopup();
    }

    // Initialize search on page load
    window.addEventListener('DOMContentLoaded', () => {
      filterPoiSearch('');
    });"""

    if old_search_js:
        html = html[:old_search_js.start()] + new_search_js + html[old_search_js.end():]

    with open(index_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Updated {index_path} successfully with 'Private Domains' layer!")

    # Sync sector1_25mile_interactive_map.html with index.html
    sector1_path = "sector1_25mile_interactive_map.html"
    shutil.copyfile(index_path, sector1_path)
    print(f"Synchronized {sector1_path} with {index_path}!")


def sync_extra_scan_layers():
    """Ensure the 6 verified open-data scan layers are preserved across all 4 HTML maps."""
    extra_options = (
        '          <option value="njgin_2019">NJGIN 2019 Natural Color Aerial (WMS)</option>\n'
        '          <option value="usgs_naip">USDA NAIP Aerial Imagery (0.6m)</option>\n'
        '          <option value="sentinel2_cloudless">ESA Sentinel-2 Cloudless (10m)</option>\n'
        '          <option value="macrostrat_geology">Macrostrat Bedrock &amp; Surficial Geology</option>\n'
        '          <option value="nasa_gibs_thermal">NASA GIBS MODIS Thermal IR (LST)</option>\n'
        '          <option value="usgs_nhd_hydro">USGS NHD Hydrography (Water)</option>'
    )
    extra_basemaps_js = (
        "      njgin_2019: {\n"
        "        id: 'njgin_2019',\n"
        "        name: 'NJGIN 2019 Natural Color Aerial (WMS)',\n"
        "        type: 'wms',\n"
        "        url: 'https://img.nj.gov/imagerywms/Natural2019',\n"
        "        options: { layers: 'Natural2019', format: 'image/png', transparent: false, maxNativeZoom: 19, maxZoom: 21, minZoom: 7, attribution: 'NJOGIS / NJGIN 2019 WMS' }\n"
        "      },\n"
        "      usgs_naip: {\n"
        "        id: 'usgs_naip',\n"
        "        name: 'USDA NAIP Aerial Imagery (0.6m)',\n"
        "        type: 'wms',\n"
        "        url: 'https://imagery.nationalmap.gov/arcgis/services/USGSNAIPImagery/ImageServer/WMSServer',\n"
        "        options: { layers: 'USGSNAIPImagery', format: 'image/png', transparent: false, maxNativeZoom: 18, maxZoom: 21, minZoom: 7, attribution: 'USDA NAIP (0.6m)' }\n"
        "      },\n"
        "      sentinel2_cloudless: {\n"
        "        id: 'sentinel2_cloudless',\n"
        "        name: 'ESA Sentinel-2 Cloudless (10m)',\n"
        "        type: 'tile',\n"
        "        url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2023_3857/default/g/{z}/{y}/{x}.jpg',\n"
        "        options: { maxNativeZoom: 16, maxZoom: 21, minZoom: 7, attribution: 'EOX / ESA Sentinel-2 Cloudless (10m)' }\n"
        "      },\n"
        "      macrostrat_geology: {\n"
        "        id: 'macrostrat_geology',\n"
        "        name: 'Macrostrat Bedrock & Surficial Geology',\n"
        "        type: 'tile',\n"
        "        url: 'https://tiles.macrostrat.org/carto/{z}/{x}/{y}.png',\n"
        "        options: { maxNativeZoom: 16, maxZoom: 21, minZoom: 7, attribution: 'Macrostrat Bedrock & Surficial Geology' }\n"
        "      },\n"
        "      nasa_gibs_thermal: {\n"
        "        id: 'nasa_gibs_thermal',\n"
        "        name: 'NASA GIBS MODIS Thermal IR (LST)',\n"
        "        type: 'tile',\n"
        "        url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_Land_Surface_Temp_Day/default/2026-12-01/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png',\n"
        "        options: { maxNativeZoom: 7, maxZoom: 21, minZoom: 7, attribution: 'NASA GIBS MODIS Land Surface Temp Day' }\n"
        "      },\n"
        "      usgs_nhd_hydro: {\n"
        "        id: 'usgs_nhd_hydro',\n"
        "        name: 'USGS NHD Hydrography (Water)',\n"
        "        type: 'tile',\n"
        "        url: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSHydroCached/MapServer/tile/{z}/{y}/{x}',\n"
        "        options: { maxNativeZoom: 16, maxZoom: 21, minZoom: 7, attribution: 'USGS NHD Hydrography' }\n"
        "      }"
    )

    for map_file in ["SAO_100Mile_Merged_Master_Interactive_GIS_Map.html", "SAO_100Mile_New_Locations_Interactive_GIS_Map.html"]:
        if not os.path.exists(map_file):
            continue
        with open(map_file, "r", encoding="utf-8") as f:
            content = f.read()
        if "sentinel2_cloudless" in content:
            continue
        content = content.replace(
            '          <option value="carto_dark">Carto Dark Vector (carto.com / Requires Key)</option>\n        </select>',
            '          <option value="carto_dark">Carto Dark Vector (carto.com / Requires Key)</option>\n' + extra_options + '\n        </select>'
        )
        content = content.replace(
            "        options: { subdomains: 'abcd', maxNativeZoom: 19, maxZoom: 21, minZoom: 7, attribution: '&copy; Carto Dark OSM contributors' }\n      }\n    };",
            "        options: { subdomains: 'abcd', maxNativeZoom: 19, maxZoom: 21, minZoom: 7, attribution: '&copy; Carto Dark OSM contributors' }\n      },\n" + extra_basemaps_js + "\n    };"
        )
        with open(map_file, "w", encoding="utf-8") as f:
            f.write(content)

    extra_radios = (
        '          <label class="basemap-option">\n'
        '            <input type="radio" name="basemap" value="njgin2019">\n'
        '            <span>📷 NJGIN 2019 Natural Color Aerial (WMS)</span>\n'
        '          </label>\n'
        '          <label class="basemap-option">\n'
        '            <input type="radio" name="basemap" value="usgsNaip">\n'
        '            <span>🛩️ USDA NAIP Aerial Imagery (0.6m)</span>\n'
        '          </label>\n'
        '          <label class="basemap-option">\n'
        '            <input type="radio" name="basemap" value="sentinel2">\n'
        '            <span>🛰️ ESA Sentinel-2 Cloudless (10m)</span>\n'
        '          </label>\n'
        '          <label class="basemap-option">\n'
        '            <input type="radio" name="basemap" value="macrostrat">\n'
        '            <span>🪨 Macrostrat Bedrock &amp; Surficial Geology</span>\n'
        '          </label>\n'
        '          <label class="basemap-option">\n'
        '            <input type="radio" name="basemap" value="nasaThermal">\n'
        '            <span>🌡️ NASA GIBS MODIS Thermal IR (LST)</span>\n'
        '          </label>\n'
        '          <label class="basemap-option">\n'
        '            <input type="radio" name="basemap" value="usgsHydro">\n'
        '            <span>💧 USGS NHD Hydrography (Water)</span>\n'
        '          </label>'
    )
    extra_index_js = (
        "    // 6. NJGIN 2019 Natural Color Aerial (WMS)\n"
        "    const njgin2019 = L.tileLayer.wms('https://img.nj.gov/imagerywms/Natural2019', {\n"
        "      layers: 'Natural2019', format: 'image/png', transparent: false,\n"
        "      attribution: 'NJOGIS / NJGIN 2019 WMS', maxNativeZoom: 19, maxZoom: 21\n"
        "    });\n"
        "    // 7. USDA NAIP Aerial Imagery (0.6m)\n"
        "    const usgsNaip = L.tileLayer.wms('https://imagery.nationalmap.gov/arcgis/services/USGSNAIPImagery/ImageServer/WMSServer', {\n"
        "      layers: 'USGSNAIPImagery', format: 'image/png', transparent: false,\n"
        "      attribution: 'USDA NAIP (0.6m)', maxNativeZoom: 18, maxZoom: 21\n"
        "    });\n"
        "    // 8. ESA Sentinel-2 Cloudless (10m)\n"
        "    const sentinel2 = L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2023_3857/default/g/{z}/{y}/{x}.jpg', {\n"
        "      attribution: 'EOX / ESA Sentinel-2 Cloudless (10m)', maxNativeZoom: 16, maxZoom: 21\n"
        "    });\n"
        "    // 9. Macrostrat Bedrock & Surficial Geology\n"
        "    const macrostrat = L.tileLayer('https://tiles.macrostrat.org/carto/{z}/{x}/{y}.png', {\n"
        "      attribution: 'Macrostrat Bedrock & Surficial Geology', maxNativeZoom: 16, maxZoom: 21\n"
        "    });\n"
        "    // 10. NASA GIBS MODIS Thermal IR (LST)\n"
        "    const nasaThermal = L.tileLayer('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_Land_Surface_Temp_Day/default/2026-12-01/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png', {\n"
        "      attribution: 'NASA GIBS MODIS Land Surface Temp Day', maxNativeZoom: 7, maxZoom: 21\n"
        "    });\n"
        "    // 11. USGS NHD Hydrography (Water)\n"
        "    const usgsHydro = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSHydroCached/MapServer/tile/{z}/{y}/{x}', {\n"
        "      attribution: 'USGS NHD Hydrography', maxNativeZoom: 16, maxZoom: 21\n"
        "    });"
    )
    for map_file in ["index.html", "sector1_25mile_interactive_map.html"]:
        if not os.path.exists(map_file):
            continue
        with open(map_file, "r", encoding="utf-8") as f:
            content = f.read()
        if "macrostrat" in content:
            continue
        content = content.replace(
            '            <span>🧭 OpenStreetMap Carto Grid</span>\n          </label>\n        </div>',
            '            <span>🧭 OpenStreetMap Carto Grid</span>\n          </label>\n' + extra_radios + '\n        </div>'
        )
        content = content.replace(
            "    // Overlay Reference Labels",
            extra_index_js + "\n\n    // Overlay Reference Labels"
        )
        content = content.replace(
            "      'osm': osm\n    };",
            "      'osm': osm,\n      'njgin2019': njgin2019,\n      'usgsNaip': usgsNaip,\n      'sentinel2': sentinel2,\n      'macrostrat': macrostrat,\n      'nasaThermal': nasaThermal,\n      'usgsHydro': usgsHydro\n    };"
        )
        with open(map_file, "w", encoding="utf-8") as f:
            f.write(content)

    # Ensure window.map, ai_xray_inspector.js, and window_manager.js are wired into all 4 root maps
    for map_file in [
        "SAO_100Mile_Merged_Master_Interactive_GIS_Map.html",
        "SAO_100Mile_New_Locations_Interactive_GIS_Map.html",
        "index.html",
        "sector1_25mile_interactive_map.html",
    ]:
        if not os.path.exists(map_file):
            continue
        with open(map_file, "r", encoding="utf-8") as f:
            c = f.read()
        changed = False
        if "window.map = map;" not in c and "const map = L.map(" in c:
            c = c.replace("const map = L.map(", "const map = window.map = L.map(", 1)
            changed = True
        if "mobile_maps/ai_xray_inspector.js" not in c:
            c = c.replace("</body>", '  <script type="module" src="mobile_maps/ai_xray_inspector.js"></script>\n</body>')
            changed = True
        if "mobile_maps/window_manager.js" not in c:
            c = c.replace("</body>", '  <script src="mobile_maps/window_manager.js"></script>\n</body>')
            changed = True
        if changed:
            with open(map_file, "w", encoding="utf-8") as f:
                f.write(c)


if __name__ == "__main__":
    upgrade_dossier_markdown()
    upgrade_master_map()
    upgrade_new_168_map()
    upgrade_index_html()
    sync_extra_scan_layers()
