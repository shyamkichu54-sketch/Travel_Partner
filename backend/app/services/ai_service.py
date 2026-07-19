import json
import asyncio
from typing import AsyncGenerator, Dict, Any
from app.prompts.system import build_travel_prompt
from app.core.config import settings


# ─────────────────────────────────────────────
#  Real Gemini streaming generator
# ─────────────────────────────────────────────
async def _stream_from_gemini(preferences: Dict[str, Any]) -> AsyncGenerator[str, None]:
    """Streams an itinerary from Google Gemini using the google-generativeai SDK."""
    try:
        import google.generativeai as genai
        from google.generativeai import GenerationConfig

        api_key = settings.effective_api_key
        genai.configure(api_key=api_key)

        model = genai.GenerativeModel(
            model_name="gemini-2.5-flash",
            system_instruction=(
                "You are an elite, professional AI travel architect working for VoyageAI, "
                "a premium travel planning agency. Generate comprehensive, highly personalized "
                "travel itineraries in rich Markdown format with engaging, luxury-oriented language. "
                "Always name specific real places, restaurants, hotels, and attractions."
            ),
            generation_config=GenerationConfig(
                temperature=0.8,
                max_output_tokens=4096,
            )
        )

        prompt = build_travel_prompt(preferences)

        # Use asyncio to run the blocking Gemini streaming call in a thread
        loop = asyncio.get_event_loop()

        def _generate_sync():
            return model.generate_content(prompt, stream=True)

        stream = await loop.run_in_executor(None, _generate_sync)

        for chunk in stream:
            try:
                if chunk.text:
                    yield f"data: {json.dumps({'content': chunk.text})}\n\n"
                    await asyncio.sleep(0)  # yield control back to event loop
            except Exception:
                pass  # Some chunks may not have text

        yield "data: [DONE]\n\n"

    except ImportError:
        # Fallback if google-generativeai not installed
        async for chunk in _stream_from_gemini_http(preferences):
            yield chunk


# ─────────────────────────────────────────────
#  Gemini via direct HTTP API (primary for search grounding)
# ─────────────────────────────────────────────
async def _stream_from_gemini_http(preferences: Dict[str, Any]) -> AsyncGenerator[str, None]:
    """Calls Gemini API via httpx directly to support Google Search grounding."""
    import httpx

    api_key = settings.effective_api_key
    prompt = build_travel_prompt(preferences)

    # Use gemini-2.5-flash for up-to-date search grounding capabilities
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?key={api_key}&alt=sse"

    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": prompt}]
            }
        ],
        "systemInstruction": {
            "parts": [
                {
                    "text": (
                        "You are an elite, professional AI travel architect working for VoyageAI. "
                        "Generate comprehensive, personalized travel itineraries in rich Markdown format. "
                        "Name actual hotels, restaurants, and attractions."
                    )
                }
            ]
        },
        "tools": [{"google_search": {}}],
        "generationConfig": {
            "temperature": 0.8,
            "maxOutputTokens": 4096,
        }
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        async with client.stream("POST", url, json=payload) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    data_str = line[6:]
                    if data_str.strip() == "[DONE]":
                        break
                    try:
                        data = json.loads(data_str)
                        candidates = data.get("candidates", [])
                        for candidate in candidates:
                            content = candidate.get("content", {})
                            parts = content.get("parts", [])
                            for part in parts:
                                text = part.get("text", "")
                                if text:
                                    yield f"data: {json.dumps({'content': text})}\n\n"
                                    await asyncio.sleep(0)
                    except (json.JSONDecodeError, KeyError):
                        continue

    yield "data: [DONE]\n\n"


# ─────────────────────────────────────────────
#  Mock fallback generator (no API key needed)
# ─────────────────────────────────────────────
async def _stream_mock(preferences: Dict[str, Any]) -> AsyncGenerator[str, None]:
    """Falls back to a pre-written mock itinerary when no valid API key is set."""
    destination = preferences.get("destination", "Unknown Destination")
    budget = preferences.get("budget", "Standard")
    travel_style = preferences.get("travel_style", "")
    start_date = preferences.get("start_date", "")
    end_date = preferences.get("end_date", "")
    country = preferences.get("country", "")
    interests_raw = preferences.get("interests", [])
    interests = ", ".join(interests_raw) if isinstance(interests_raw, list) else str(interests_raw)

    location = f"{destination}, {country}" if country else destination

    mock_markdown = f"""# Trip Summary
Your **{budget.lower()}** {travel_style.lower()} getaway to **{location}** is fully planned! Get ready for an incredible journey blending culture, relaxation, and adventure.

## Destination Overview
{destination} is a spectacular destination known for its vibrant culture, stunning architecture, and unforgettable culinary experiences. Whether you are a first-time visitor or a seasoned traveller, {destination} has something magical to offer at every turn.

## Best Time To Visit & Weather
The ideal time to visit is during the shoulder seasons (Spring or Autumn) when the weather is mild and the crowds are thinner. Expect temperatures around 65°F - 75°F (18°C - 24°C).

## Essential Information
- **Currency**: Local currency (Credit cards widely accepted).
- **Language**: English is commonly spoken in tourist areas.
- **Visa**: Check visa requirements for your nationality before booking.
- **Emergency Contact**: Dial 112 (EU) or 911 (Americas) depending on the region.

## Getting There & Transportation
- **Arrival**: Take the express train from the main airport directly to the city centre.
- **Getting Around**: The local subway/metro system is highly efficient. Consider renting a bike for scenic routes!
- **Day Trips**: Hire a car or join a group tour for excursions outside the city.

## Accommodation Recommendations
*Based on your {budget} budget:*
- **Top Pick**: The Grand Plaza Hotel — central location, great city views, excellent service.
- **Alternative**: Cozy Boutique Inn — quiet neighbourhood, highly rated breakfast included.
- **Budget Option**: Central Hostel & Suites — modern dorms and private rooms, great social vibe.

## Day-by-Day Itinerary

### Day 1: Arrival & First Impressions
- **Morning**: Arrive, check into your hotel, and freshen up. Grab a coffee at a local artisan café.
- **Afternoon**: Take a self-guided walking tour of the historic downtown — soak in the architecture.
- **Evening**: Welcome dinner at a highly-rated traditional restaurant with local specialties.
- **Night**: Stroll the main promenade or waterfront area to get your bearings.

### Day 2: Culture & Sights
- **Morning**: Visit the main national museum or cultural centre. Book tickets in advance!
- **Afternoon**: Explore the botanical gardens or a nearby landmark. Take plenty of photos.
- **Evening**: Catch a local show, rooftop bar, or enjoy a quiet sunset dinner.

### Day 3: Hidden Gems & Local Flavours
- **Morning**: Visit a local market — sample street food and pick up handmade souvenirs.
- **Afternoon**: Discover a hidden neighbourhood recommended by locals, away from the tourist trail.
- **Evening**: Cooking class or food tour for an immersive culinary experience.

{f"### Day 4+: Tailored to Your Interests: {interests}" if interests else ""}
- Continue exploring based on your passions — museums, hiking, beaches, nightlife, or day trips.
- Ask your hotel concierge for the latest local recommendations.

## Dining & Local Cuisine
- **Must-Try Dishes**: Explore the region's signature dishes — ask locals for their favourites.
- **Best Areas to Eat**: Head to the old town or food market district for authentic flavours.
- **Dietary Needs**: Most restaurants accommodate vegetarian/vegan requests with advance notice.

## Hidden Gems & Local Tips
- Explore neighbourhood side streets beyond the main tourist zones.
- Visit local markets early morning for the freshest produce and authentic atmosphere.
- Download Google Translate and offline maps before departing.

## Travel & Safety Tips
- Keep your valuables secure in crowded areas and use a money belt.
- Always carry a reusable water bottle and stay hydrated.
- Download offline maps before heading out — saves data and battery.
- Learn a few basic phrases in the local language — it goes a long way!
- Keep a copy of your passport and travel insurance details stored in the cloud.

## Estimated Budget Breakdown
- **Accommodation**: 35%
- **Food & Dining**: 30%
- **Activities & Entrance Fees**: 20%
- **Local Transport**: 10%
- **Shopping & Miscellaneous**: 5%

---
*✈️ Have an incredible trip to {destination}! — Crafted with care by VoyageAI*
"""

    await asyncio.sleep(0.8)

    # Stream word by word to simulate AI typing effect
    words = mock_markdown.split(" ")
    try:
        for word in words:
            content = word + " "
            yield f"data: {json.dumps({'content': content})}\n\n"
            await asyncio.sleep(0.02)

        yield "data: [DONE]\n\n"

    except Exception as e:
        yield f"data: {json.dumps({'error': str(e)})}\n\n"
        yield "data: [DONE]\n\n"


# ─────────────────────────────────────────────
#  Public entry point used by the API router
# ─────────────────────────────────────────────
async def stream_itinerary(preferences: Dict[str, Any]) -> AsyncGenerator[str, None]:
    """
    Streams a personalized travel itinerary.
    Uses real Gemini API if GEMINI_API_KEY is configured, otherwise falls back to mock.
    """
    api_key = settings.effective_api_key
    use_real_ai = api_key and api_key not in ("", "your_openai_api_key_here", "your_gemini_api_key_here")

    if use_real_ai:
        try:
            # Prioritize direct HTTP streaming with Google Search grounding
            async for chunk in _stream_from_gemini_http(preferences):
                yield chunk
        except Exception as e:
            print(f"[VoyageAI] Gemini HTTP error: {e}, trying legacy SDK fallback...")
            try:
                async for chunk in _stream_from_gemini(preferences):
                    yield chunk
            except Exception as sdk_error:
                print(f"[VoyageAI] Gemini SDK fallback error: {sdk_error}, falling back to mock...")
                error_notice = f"data: {json.dumps({'content': '> ⚠️ AI service unavailable. Showing sample itinerary.\\n\\n'})}\n\n"
                yield error_notice
                async for chunk in _stream_mock(preferences):
                    yield chunk
    else:
        async for chunk in _stream_mock(preferences):
            yield chunk
