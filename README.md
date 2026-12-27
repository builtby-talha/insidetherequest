# Inside the Request

**Live Demo:** [https://insidetherequest.pythonanywhere.com](https://insidetherequest.pythonanywhere.com)

**Look beyond the answer.** Inside the Request is an interactive educational web app that shows what actually happens between typing a question and receiving a result.

Instead of treating a computer like a black box, users inspect each real stage—from character encoding and word filtering to rule routing, local CPU math, dataset scoring, and live DNS + HTTP API calls.

## What It Demonstrates

1. **Text to Binary (`0`s and `1`s):** Interactive 8-bit switchboard (`128` down to `1`) where users can click any character or flip switches live, with simple definitions for binary numbers and bytes.
2. **Word Tokenization & Filtering:** Separates grammar filler words from meaningful keywords and lets users click any word to see why it was kept or dropped.
3. **Rule-Based Routing (3 Distinct Paths + Honest Fallback):**
   - **Math (`Calculate 245 * 18`):** Solved 100% locally on your CPU in sub-millisecond time—no Wi-Fi, DNS, or database needed.
   - **Local Search (`Search for universities in Germany`):** Scans a local 14-record dataset and ranks exact keyword matches. If a country or query isn't in the local list (e.g. `universities in Japan`), it falls back to **OpenAlex** via a live DNS lookup and HTTP request.
   - **Live Weather (`What is the weather in Istanbul?`):** Resolves `api.open-meteo.com` via DNS (`socket.gethostbyname`) and fetches real weather from **Open-Meteo**—while clearly distinguishing our own code from external servers.
   - **Unsupported Requests:** Stops honestly at the rule check rather than pretending to understand or inventing fake steps.

## Tech Stack

- **Backend:** Python, Flask, built-in `socket` (DNS lookup) & `urllib.request`
- **Frontend:** HTML, CSS, vanilla JavaScript (zero external frontend frameworks)
- **External Free APIs (no API keys required):**
  - [Open-Meteo](https://open-meteo.com/) for live geocoding and weather
  - [OpenAlex](https://openalex.org/) for online university search fallback

## Project Structure

```text
insidetherequest/
├── app.py                 # Flask server, /, /<legal>, and /api/trace routes
├── handlers.py            # Binary preview, tokenizer, math, search, and weather handlers
├── requirements.txt       # Python dependencies (Flask)
├── .gitignore
├── templates/
│   ├── index.html         # Main interactive explorer
│   └── legal.html         # Shared template for /privacy, /terms, and /cookies
└── static/
    ├── style.css          # Layout, responsive rules, and subtle transitions
    └── script.js          # Interactive switchboard, stage diagrams, and modals
```

## Run Locally

1. Clone the repository and open the folder:
   ```bash
   git clone <your-repo-url>
   cd insidetherequest
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the Flask server:
   ```bash
   python app.py
   ```
4. Open `http://127.0.0.1:5000/` in your browser.

## Free Hosting on PythonAnywhere

1. Create a free Beginner account on [pythonanywhere.com](https://www.pythonanywhere.com/) (no credit card required).
2. Open a **Bash** console and run:
   ```bash
   git clone https://github.com/builtby-talha/insidetherequest.git
   pip install --user -r insidetherequest/requirements.txt
   ```
3. In the **Web** tab, create a new **Flask** web app and point its WSGI file to `/home/YOUR_USERNAME/insidetherequest` (`from app import app as application`), then click **Reload**.
