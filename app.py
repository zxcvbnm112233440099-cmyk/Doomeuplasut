import math
from flask import Flask, render_template, request, abort

app = Flask(__name__)
SITE_NAME = "ดูเมะอัพล่าสุด"
PER_PAGE = 12

CATEGORIES = [
    ("all", "ทั้งหมด"),
    ("chinese-thai-dub", "อนิเมะจีน พากย์ไทย"),
    ("chinese-sub", "อนิเมะจีน ซับไทย"),
    ("fantasy", "แฟนตาซี"),
    ("action", "แอ็คชั่น"),
    ("romance", "โรแมนติก"),
]

# ข้อมูลตัวอย่าง — เปลี่ยนเป็นฐานข้อมูล (SQLite/Postgres) ภายหลังได้
ANIME = [
    {
        "id": i,
        "title": f"อนิเมะตัวอย่างเรื่องที่ {i}",
        "cat": ["chinese-thai-dub", "chinese-sub", "fantasy", "action", "romance"][i % 5],
        "episode": (i * 3) % 40 + 1,
        "year": 2024 + i % 3,
        "quality": "HD" if i % 2 else "4K",
        "hue": (i * 37) % 360,
        "synopsis": "เรื่องย่อตัวอย่าง ใส่เรื่องย่อจริงของเรื่องนี้ที่นี่",
        "embed": "",  # ใส่ลิงก์ embed ของวิดีโอที่คุณมีสิทธิ์เผยแพร่
    }
    for i in range(1, 41)
]


def get_by_id(aid):
    return next((a for a in ANIME if a["id"] == aid), None)


@app.context_processor
def inject_globals():
    return {"site_name": SITE_NAME, "categories": CATEGORIES}


@app.route("/")
def home():
    latest = sorted(ANIME, key=lambda a: -a["id"])[:12]
    return render_template("home.html", latest=latest)


@app.route("/category/<slug>/")
def category(slug):
    if slug not in dict(CATEGORIES):
        abort(404)
    q = request.args.get("q", "").strip()
    items = [a for a in ANIME if slug == "all" or a["cat"] == slug]
    if q:
        items = [a for a in items if q.lower() in a["title"].lower()]
    items.sort(key=lambda a: -a["id"])
    page = max(int(request.args.get("page", 1) or 1), 1)
    pages = max(math.ceil(len(items) / PER_PAGE), 1)
    page = min(page, pages)
    chunk = items[(page - 1) * PER_PAGE : page * PER_PAGE]
    return render_template(
        "category.html", items=chunk, slug=slug, label=dict(CATEGORIES)[slug],
        page=page, pages=pages, q=q, total=len(items),
    )


@app.route("/anime/<int:aid>/")
def detail(aid):
    a = get_by_id(aid) or abort(404)
    related = [x for x in ANIME if x["cat"] == a["cat"] and x["id"] != aid][:6]
    return render_template("detail.html", a=a, related=related)


@app.route("/watch/<int:aid>/<int:ep>/")
def watch(aid, ep):
    a = get_by_id(aid) or abort(404)
    if not 1 <= ep <= a["episode"]:
        abort(404)
    return render_template("watch.html", a=a, ep=ep)


if __name__ == "__main__":
    app.run(debug=True)
