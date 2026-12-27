from flask import Flask, abort, jsonify, render_template, request
from handlers import process_request

app = Flask(__name__)

LEGAL_PAGES = {
    "privacy": {
        "title": "Privacy Policy",
        "updated": "December 2026",
        "intro": "Inside the Request is an open educational website built to show how computers process questions. We respect your privacy by collecting as little data as possible.",
        "sections": [
            {
                "heading": "1. No Accounts & No Personal Tracking",
                "body": "You do not need an account, email address, or login to use Inside the Request. We do not use advertising trackers, analytics profiles, or sell user data."
            },
            {
                "heading": "2. Questions You Type",
                "body": "Math calculations and local dataset searches run entirely inside our application server and are not saved to a database or user profile."
            },
            {
                "heading": "3. External API Requests (Weather & Online Search)",
                "body": "When you ask a weather question, our server sends only the extracted city name to Open-Meteo (open-meteo.com) to fetch live weather. When you search for a university or country not in our local list, our server sends that search query to OpenAlex (openalex.org). We never pretend to inspect private systems inside external services."
            },
            {
                "heading": "4. Standard Server Logs",
                "body": "Like any web server, the hosting environment may temporarily process basic network request data (such as IP address and timestamp) solely to deliver pages and keep the service secure."
            }
        ]
    },
    "terms": {
        "title": "Terms of Service",
        "updated": "December 2026",
        "intro": "By using Inside the Request, you agree to these simple, fair terms for an educational web application.",
        "sections": [
            {
                "heading": "1. Educational Purpose",
                "body": "Inside the Request is designed to demonstrate how computers convert text, evaluate rules, run local logic, and communicate with external servers. It is not a substitute for professional, emergency, medical, or financial advice."
            },
            {
                "heading": "2. Accuracy & Honest Limitations",
                "body": "Live weather and university search results come from third-party public APIs (Open-Meteo and OpenAlex) and a small local dataset. While we strive for technical accuracy, we cannot guarantee 100% uptime or accuracy from external providers."
            },
            {
                "heading": "3. Acceptable Use",
                "body": "Please use the site respectfully. Do not spam automated requests, attempt to overload the server, or misuse the tool to attack external APIs."
            },
            {
                "heading": "4. No Warranties",
                "body": "This website is provided 'as is' for learning and demonstration without warranties of any kind."
            }
        ]
    },
    "cookies": {
        "title": "Cookie Policy",
        "updated": "December 2026",
        "intro": "Good news: Inside the Request keeps things simple and transparent when it comes to browser cookies.",
        "sections": [
            {
                "heading": "1. What Are Cookies?",
                "body": "Cookies are small text files that websites store in your browser to remember logins, preferences, or track activity across pages."
            },
            {
                "heading": "2. Cookies Used on This Site",
                "body": "Inside the Request does NOT set any advertising, analytics, or tracking cookies. Everything you explore—binary switches, word filters, and journey steps—runs purely in temporary page memory and resets when you refresh."
            },
            {
                "heading": "3. Essential Infrastructure",
                "body": "If deployed behind a standard web hosting provider (such as PythonAnywhere or Cloudflare), that host may set strictly necessary security cookies to protect against abuse. You can block or clear cookies anytime in your browser settings without breaking this site."
            }
        ]
    }
}


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/<slug>")
def legal_page(slug):
    page = LEGAL_PAGES.get(slug)
    if not page:
        abort(404)
    return render_template("legal.html", page=page, active_slug=slug)


@app.route("/api/trace")
def trace():
    user_text = request.args.get("q", "").strip()
    if not user_text:
        return jsonify({"error": "Please enter a request."}), 400
    return jsonify(process_request(user_text))


if __name__ == "__main__":
    app.run(debug=True)
