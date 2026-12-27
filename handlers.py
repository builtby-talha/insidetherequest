import re
import time
import json
import socket
import urllib.parse
import urllib.request

FILLER_WORDS = {"what", "is", "the", "in", "for", "of", "a", "an", "to", "me", "tell", "best", "about", "please"}
KNOWLEDGE_BASE = [
    {"title": "Technical University of Munich (TUM)", "tags": ["universities", "university", "germany", "engineering"], "info": "Top public university in Munich, Germany."},
    {"title": "LMU Munich", "tags": ["universities", "university", "germany", "science"], "info": "Leading research university in Munich, Germany."},
    {"title": "Middle East Technical University (METU)", "tags": ["universities", "university", "turkey", "engineering"], "info": "Leading public technical university in Ankara, Turkey."},
    {"title": "Istanbul Technical University (ITU)", "tags": ["universities", "university", "turkey", "istanbul"], "info": "Historic public engineering university in Istanbul, Turkey."},
    {"title": "University of Oxford", "tags": ["universities", "university", "england", "uk", "britain"], "info": "World-renowned research university in Oxford, England."},
    {"title": "University of Cambridge", "tags": ["universities", "university", "england", "uk", "britain"], "info": "Historic collegiate research university in Cambridge, England."},
    {"title": "Sorbonne University", "tags": ["universities", "university", "france", "paris"], "info": "Major public research university in Paris, France."},
    {"title": "École Polytechnique", "tags": ["universities", "university", "france", "engineering"], "info": "Leading French science and engineering institution near Paris."},
    {"title": "University of Bologna", "tags": ["universities", "university", "italy", "history"], "info": "Founded in 1088, the oldest continuously operating university in Italy."},
    {"title": "Politecnico di Milano", "tags": ["universities", "university", "italy", "engineering"], "info": "Top technical university in Milan, Italy."},
    {"title": "Massachusetts Institute of Technology (MIT)", "tags": ["universities", "university", "america", "usa", "engineering"], "info": "Leading science and technology university in the United States."},
    {"title": "Stanford University", "tags": ["universities", "university", "america", "usa", "research"], "info": "Major research university in California, United States."},
    {"title": "University of Toronto", "tags": ["universities", "university", "canada", "research"], "info": "Top public research university in Toronto, Canada."},
    {"title": "McGill University", "tags": ["universities", "university", "canada", "montreal"], "info": "Leading English-language research university in Montreal, Canada."},
]

def text_to_binary_preview(text):
    return [{"char": ch, "code": ord(ch), "binary": format(ord(ch), "08b")} for ch in text[:10]]

def tokenize(text):
    cleaned = re.sub(r"[^\w\s\+\-\*\/\%\.]", "", text.lower())
    words = cleaned.split()
    keywords = [w for w in words if w not in FILLER_WORDS]
    return words, keywords

def try_solve_math(text):
    clean = text.replace("×", "*").replace("÷", "/")
    clean = re.sub(r"(\d)\s*[xX]\s*(\d)", r"\1 * \2", clean)
    match = re.search(r"(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)", clean)
    if not match:
        return None

    num1 = float(match.group(1))
    op = match.group(2)
    num2 = float(match.group(3))

    if op == "+": answer = num1 + num2
    elif op == "-": answer = num1 - num2
    elif op == "*": answer = num1 * num2
    elif op == "/":
        if num2 == 0:
            return {"error": "Cannot divide by zero"}
        answer = num1 / num2

    # Clean up 4410.0 -> 4410 when it's a whole number
    if answer == int(answer):
        answer = int(answer)

    return {"expression": f"{match.group(1)} {op} {match.group(3)}", "answer": answer}

def try_local_search(keywords):
    generic_words = {"search", "find", "universities", "university"}
    country_triggers = {
        "germany", "turkey", "england", "uk", "britain",
        "france", "italy", "america", "usa", "canada"
    }
    if not any(word in generic_words or word in country_triggers for word in keywords):
        return None

    specific_words = [w for w in keywords if w not in generic_words]
    scored = []
    for item in KNOWLEDGE_BASE:
        if specific_words:
            score = sum(1 for kw in specific_words if kw in item["tags"] or kw in item["title"].lower())
        else:
            score = sum(1 for kw in keywords if kw in item["tags"] or kw in item["title"].lower())
        scored.append({"title": item["title"], "info": item["info"], "score": score})

    scored.sort(key=lambda x: x["score"], reverse=True)
    matches = [item for item in scored if item["score"] > 0]
    if matches:
        top_score = matches[0]["score"]
        matches = [item for item in matches if item["score"] == top_score]

    return {
        "all_scores": scored,
        "matches": matches,
        "fallback_query": " ".join(specific_words),
    }


def resolve_ip(hostname):
    """Resolve DNS when direct sockets are allowed, falling back cleanly behind host proxies."""
    try:
        return socket.gethostbyname(hostname)
    except OSError:
        return "Resolved via host proxy"


def fetch_online_universities(query):
    ip_address = resolve_ip("api.openalex.org")
    url = f"https://api.openalex.org/institutions?filter=type:education&search={urllib.parse.quote(query)}&per-page=3"
    req = urllib.request.Request(url, headers={"User-Agent": "InsideTheRequest/1.0"})
    with urllib.request.urlopen(req, timeout=6) as res:
        data = json.loads(res.read().decode())

    results = []
    for item in data.get("results", []):
        name = item.get("display_name")
        code = item.get("country_code", "")
        if name:
            results.append(f"{name} ({code})" if code else name)
    return {"ip": ip_address, "universities": results}

def extract_city(user_text, keywords):
    lower = user_text.lower()
    if " in " in lower:
        return lower.split(" in ", 1)[1].strip(" ?.!").title()
    others = [w for w in keywords if w != "weather"]
    return others[0].title() if others else "London"


def fetch_live_weather(city):
    ip_address = resolve_ip("api.open-meteo.com")

    geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={urllib.parse.quote(city)}&count=1"
    with urllib.request.urlopen(geo_url, timeout=6) as res:
        geo_data = json.loads(res.read().decode())

    if not geo_data.get("results"):
        return {"error": f"City '{city}' not found.", "ip": ip_address}

    place = geo_data["results"][0]
    weather_url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={place['latitude']}&longitude={place['longitude']}&current_weather=true"
    )
    with urllib.request.urlopen(weather_url, timeout=6) as res:
        weather_data = json.loads(res.read().decode())

    current = weather_data["current_weather"]
    return {
        "city": place["name"],
        "country": place.get("country", ""),
        "ip": ip_address,
        "temperature": current["temperature"],
        "windspeed": current["windspeed"],
        "raw_current": current,
    }

def process_request(user_text):
    start_time = time.perf_counter()
    binary_data = text_to_binary_preview(user_text)
    words, keywords = tokenize(user_text)

    stages = [
        {
            "title": "1. Text Becomes Binary",
            "badge": "Real Operation",
            "summary": "Computers do not understand letters. Your text was converted into 0s and 1s.",
            "data": {"binary": binary_data},
        },
        {
            "title": "2. Breaking Into Words",
            "badge": "Real Operation",
            "summary": "The computer splits your sentence into words and removes filler words like 'what' or 'the'.",
            "data": {"all_words": words, "keywords": keywords},
        },
    ]

    # --- PATH 1: MATH (Local CPU) ---
    math_info = try_solve_math(user_text)
    if math_info and "error" in math_info:
        stages.append({
            "title": "3. Rule Matched: Math (Error)",
            "badge": "Real Operation",
            "summary": math_info["error"],
            "data": {"error": math_info["error"]},
        })
        return {"type": "math", "supported": False, "stages": stages, "result": math_info["error"]}
    if math_info and "answer" in math_info:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 3)
        stages.append({
            "title": "3. Rule Matched: Math",
            "badge": "Real Operation",
            "summary": "Numbers and a math symbol were found. No internet or database is needed.",
            "data": {"expression": math_info["expression"]},
        })
        stages.append({
            "title": "4. Solved on Your CPU",
            "badge": "Real Operation",
            "summary": f"Your processor solved {math_info['expression']} locally in {elapsed_ms} ms.",
            "data": {"answer": math_info["answer"], "time_ms": elapsed_ms},
        })
        return {"type": "math", "supported": True, "stages": stages, "result": f"{math_info['expression']} = {math_info['answer']}"}

        # --- PATH 2: LOCAL SEARCH (with External API Fallback) ---
    search_info = try_local_search(keywords)
    if search_info:
        matches = search_info["matches"]
        if matches:
            elapsed_ms = round((time.perf_counter() - start_time) * 1000, 3)
            stages.append({
                "title": "3. Rule Matched: Local Search",
                "badge": "Real Operation",
                "summary": "Found matching records in our local dataset, so no internet request was needed.",
                "data": {"keywords": keywords, "records_total": len(KNOWLEDGE_BASE)},
            })
            stages.append({
                "title": "4. Matching & Ranking Records",
                "badge": "Real Operation",
                "summary": f"Scanned {len(KNOWLEDGE_BASE)} records in {elapsed_ms} ms and kept only exact top matches.",
                "data": {"scores": search_info["all_scores"][:5], "time_ms": elapsed_ms},
            })
            result_text = "\n".join([f"{m['title']} — {m['info']}" for m in matches[:3]])
            return {"type": "search", "supported": True, "stages": stages, "result": result_text}

        fallback_query = search_info["fallback_query"]
        if fallback_query:
            stages.append({
                "title": "3. Not in Local Database — Routing Online",
                "badge": "Real Operation",
                "summary": f"Checked all {len(KNOWLEDGE_BASE)} local records for '{fallback_query}', found 0 matches, so the app asks an external university API (OpenAlex).",
                "data": {"query": fallback_query, "records_total": len(KNOWLEDGE_BASE)},
            })
            try:
                api_res = fetch_online_universities(fallback_query)
                elapsed_ms = round((time.perf_counter() - start_time) * 1000, 1)
                stages.append({
                    "title": "4. DNS Lookup & External University API",
                    "badge": "External Service",
                    "summary": f"DNS resolved api.openalex.org to IP {api_res['ip']}. OpenAlex returned results in {elapsed_ms} ms.",
                    "data": {"domain": "api.openalex.org", "ip_address": api_res["ip"], "time_ms": elapsed_ms, "service": "OpenAlex"},
                })
                answer = "\n".join([f"• {u}" for u in api_res["universities"]]) if api_res["universities"] else f"No universities found on OpenAlex for '{fallback_query}'."
                stages.append({
                    "title": "5. Response Received & Formatted",
                    "badge": "Real Operation",
                    "summary": "OpenAlex sent back live JSON institution data, and our app formatted it into a readable list.",
                    "data": {"universities": api_res["universities"]},
                })
                return {"type": "search_online", "supported": True, "stages": stages, "result": answer}
            except Exception as e:
                return {"type": "search_online", "supported": True, "stages": stages, "result": f"Network error calling OpenAlex: {e}"}

        # --- PATH 3: LIVE WEATHER (DNS + External API) ---
    if "weather" in keywords:
        city = extract_city(user_text, keywords)
        stages.append({
            "title": "3. Rule Matched: Weather",
            "badge": "Real Operation",
            "summary": f"The keyword 'weather' matched, and '{city}' was extracted as the location.",
            "data": {"city": city},
        })

        try:
            weather = fetch_live_weather(city)
            elapsed_ms = round((time.perf_counter() - start_time) * 1000, 1)

            if "error" in weather:
                return {"type": "weather", "supported": True, "stages": stages, "result": weather["error"]}

            stages.append({
                "title": "4. DNS Lookup & External Server",
                "badge": "External Service",
                "summary": f"DNS resolved api.open-meteo.com to IP {weather['ip']}. Your server asked Open-Meteo for {weather['city']} ({elapsed_ms} ms).",
                "data": {"domain": "api.open-meteo.com", "ip_address": weather["ip"], "time_ms": elapsed_ms},
            })
            answer = f"{weather['city']}, {weather['country']}: {weather['temperature']}°C, wind {weather['windspeed']} km/h"
            stages.append({
                "title": "5. Response Received & Formatted",
                "badge": "Real Operation",
                "summary": "Open-Meteo replied with live JSON numbers (we cannot see inside their private weather systems).",
                "data": weather["raw_current"],
            })
            return {"type": "weather", "supported": True, "stages": stages, "result": answer}

        except Exception as e:
            return {"type": "weather", "supported": True, "stages": stages, "result": f"Network error: {e}"}

    # --- FALLBACK: UNSUPPORTED ---
    stages.append({
        "title": "3. No Matching Rule Yet",
        "badge": "Real Operation",
        "summary": "None of your words matched our Weather, Math, or Search rules, so the computer stops honestly.",
        "data": {"keywords_checked": keywords},
    })
    return {"type": "unsupported", "supported": False, "stages": stages, "result": "Not supported yet."}
    