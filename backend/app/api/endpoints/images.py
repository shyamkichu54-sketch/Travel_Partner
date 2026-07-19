from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse
import httpx

router = APIRouter()

# Using Unsplash Source API (no API key required) + Pexels fallback
UNSPLASH_BASE = "https://api.unsplash.com/search/photos"
PEXELS_BASE = "https://api.pexels.com/v1/search"

# Known beautiful destination image queries for better results
DESTINATION_KEYWORDS = {
    "paris": "paris eiffel tower france",
    "london": "london big ben thames",
    "tokyo": "tokyo japan shibuya",
    "kyoto": "kyoto japan temple",
    "rome": "rome colosseum italy",
    "new york": "new york city skyline",
    "nyc": "new york city manhattan",
    "barcelona": "barcelona sagrada familia spain",
    "bali": "bali indonesia rice terrace",
    "sydney": "sydney opera house australia",
    "dubai": "dubai burj khalifa skyline",
    "singapore": "singapore marina bay skyline",
    "hawaii": "hawaii beach volcano",
    "iceland": "iceland northern lights glacier",
    "switzerland": "switzerland alps mountains",
    "cairo": "cairo egypt pyramids giza",
    "egypt": "egypt pyramids sphinx",
    "venice": "venice canal gondola italy",
    "amsterdam": "amsterdam canals netherlands",
    "prague": "prague castle czech republic",
    "istanbul": "istanbul hagia sophia turkey",
    "bangkok": "bangkok temple thailand",
    "maldives": "maldives overwater bungalow",
    "santorini": "santorini greece white houses",
    "new delhi": "new delhi india red fort",
    "delhi": "delhi india gate",
    "mumbai": "mumbai india gateway",
    "goa": "goa beach india",
    "kerala": "kerala backwaters india",
    "rajasthan": "rajasthan palace india",
    "agra": "taj mahal agra india",
}


def get_search_query(destination: str) -> str:
    """Return an optimized search query for the destination."""
    dest_lower = destination.lower().strip()
    for key, query in DESTINATION_KEYWORDS.items():
        if key in dest_lower or dest_lower in key:
            return query
    return f"{destination} travel landscape"


@router.get("/images")
async def get_destination_images(
    destination: str = Query(..., description="Destination name to fetch images for"),
    count: int = Query(default=5, le=10, description="Number of images to fetch")
):
    """
    Fetch beautiful real-world images for a travel destination.
    Uses Unsplash API (free, no key required for basic access via source API).
    """
    search_query = get_search_query(destination)

    # Use LoremFlickr as free, no-key placeholder replacement for Unsplash
    loremflickr_urls = [
        f"https://loremflickr.com/1600/900/{search_query.replace(' ', ',')}?lock={i}"
        for i in range(count)
    ]

    try:
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=False) as client:
            image_results = []
            
            # Fetch a few real images via LoremFlickr
            queries = [
                f"{search_query}",
                f"{destination} city",
                f"{destination} landmark",
                f"{destination} food culture",
                f"{destination} street",
            ]
            
            for i, q in enumerate(queries[:count]):
                encoded_q = q.replace(" ", ",")
                url = f"https://loremflickr.com/1200/800/{encoded_q}?lock={i}"
                image_results.append({
                    "url": url,
                    "alt": f"{destination} - {q}",
                    "photographer": "LoremFlickr",
                    "source": "loremflickr"
                })

            return JSONResponse({
                "destination": destination,
                "search_query": search_query,
                "images": image_results,
                "hero_image": f"https://loremflickr.com/1600/900/{search_query.replace(' ', ',')}?lock=99",
                "banner_image": f"https://loremflickr.com/1400/600/{destination.replace(' ', ',')},travel,landscape?lock=88",
            })

    except Exception as e:
        # Fallback to static LoremFlickr source URLs
        return JSONResponse({
            "destination": destination,
            "search_query": search_query,
            "images": loremflickr_urls[:count],
            "hero_image": f"https://loremflickr.com/1600/900/{search_query.replace(' ', ',')}?lock=99",
            "error": str(e)
        })
