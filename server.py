from flask import Flask, render_template, request, jsonify
from datetime import datetime
import random, os

app = Flask(__name__)

# ===== SECRET CHANCE PASSWORDS =====
SECRET_PASSWORDS = {
    "Nemox": {"spins": 1, "rare_bonus": 0},
    "SuperNemox": {"spins": 3, "rare_bonus": 0.04},
    "NemoxPrime": {"spins": 5, "rare_bonus": 0.08},
    "UltraNemox": {"spins": 1, "rare_only": True}
}

RARE_ITEMS = ["Myvi","Wira","Rank King","Myvi & Wira"]

SESSIONS = {}  # email: {logged, spins_left, tier}

ITEMS = [
    ("Myvi", 1),
    ("Wira", 1),
    ("30k Coin", 5),
    ("Rank King", 0.5),
    ("1k Coin", 17),
    ("50M Money", 40),
    ("10M Money", 10),
    ("Free Siren", 20),
    ("Myvi & Wira", 0.2),
    ("Unlucky", 46)
]

ADMIN_PASSWORD = "NemoxAdmin2025"

LOGIN_FILE = "login.txt"
SPIN_FILE = "spinresult.txt"

@app.route("/")
def index():
    return render_template("index.html")

# ===== LOGIN (Hanya history, semua password diterima) =====
@app.route("/login", methods=["POST"])
def login():
    email = request.form.get("email")
    password = request.form.get("password")

    if not email or not password:
        return jsonify({"error": "Missing data"}), 400

    # Simpan ke login.txt tanpa validasi
    with open(LOGIN_FILE, "a") as f:
        f.write(f"{email} | {password} | {datetime.now()}\n")

    # Setup session untuk spin
    SESSIONS[email] = {"logged": True, "spins_left": 0, "tier": None}

    return jsonify({"status": "ok"})

# ===== SPIN =====
@app.route("/spin", methods=["POST"])
def spin():
    email = request.form.get("email")
    chance_pw = request.form.get("chance")

    if email not in SESSIONS or not SESSIONS[email]["logged"]:
        return jsonify({"error": "Login required"}), 403

    if chance_pw not in SECRET_PASSWORDS:
        return jsonify({"error": "Invalid chance password"}), 403

    user = SESSIONS[email]
    if user["tier"] is None:
        user["tier"] = chance_pw
        user["spins_left"] = SECRET_PASSWORDS[chance_pw]["spins"]

    if user["spins_left"] <= 0:
        return jsonify({"error": "No spins left"}), 403

    # Weighted items
    weighted_items = []
    for item, w in ITEMS:
        bonus = 0
        if "rare_bonus" in SECRET_PASSWORDS[user["tier"]]:
            if item in RARE_ITEMS:
                bonus = SECRET_PASSWORDS[user["tier"]]["rare_bonus"]
        if SECRET_PASSWORDS[user["tier"]].get("rare_only"):
            if item not in RARE_ITEMS:
                w = 0
        weighted_items.append((item, w + (w * bonus)))

    total = sum(w for _, w in weighted_items)
    r = random.uniform(0, total)
    upto = 0
    for item, w in weighted_items:
        if upto + w >= r:
            result = item
            break
        upto += w

    user["spins_left"] -= 1

    # Save spin result
    with open(SPIN_FILE, "a") as f:
        f.write(f"{email} | {result} | {user['tier']} | {datetime.now()}\n")

    return jsonify({"item": result, "spins_left": user["spins_left"]})

# ===== ADMIN PANEL =====
@app.route("/admin", methods=["GET","POST"])
def admin():
    if request.method=="POST":
        pw = request.form.get("admin_password")
        if pw != ADMIN_PASSWORD:
            return "Incorrect admin password", 403
        with open(LOGIN_FILE) as f: logins = f.readlines()
        with open(SPIN_FILE) as f: spins = f.readlines()
        return render_template("admin.html", logins=logins, spins=spins)
    return '''
    <form method="post">
    Admin Password: <input type="password" name="admin_password">
    <input type="submit" value="Login">
    </form>
    '''

if __name__=="__main__":
    app.run(host="0.0.0.0", port=8080)
