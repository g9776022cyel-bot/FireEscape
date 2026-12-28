"""Resolve CC0 files from Poly Haven, check integrity, and pack for self-hosting."""
import hashlib, json, pathlib, shutil, urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/"dist"
GROUPS={"wall":"painted_plaster_wall","floor":"tiled_floor_001","wood":"oak_veneer_01"}
MAPS={"map":("diff","diffuse"),"normalMap":("nor_gl","normal_gl"),"roughnessMap":("rough","roughness")}
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"FireEscape/0.0.11 (github.com/g9776022cyel-bot/FireEscape)"})
    with urllib.request.urlopen(req,timeout=60) as r:
        return r.read()
def main():
    if OUT.exists(): shutil.rmtree(OUT)
    OUT.mkdir()
    (OUT/"assets").mkdir()
    (OUT/"vendor").mkdir()
    for name in ("index.html","exit-lights.js","scenes.js","ward-model.js","interiors.js","chapters.js","ward-light.js","renderer.js","ASSETS_LICENSE.md",".nojekyll"):
        shutil.copy2(ROOT/name,OUT/name)
    (OUT/"audio").mkdir()
    shutil.copy2(ROOT/"audio"/"B06-this-way.mp3",OUT/"audio"/"B06-this-way.mp3")
    manifest=[]
    for group,id in GROUPS.items():
        data=json.loads(get("https://api.polyhaven.com/files/"+id))
        for prop,aliases in MAPS.items():
            k=next((name for name in data if name.casefold() in aliases),None)
            if not k: raise ValueError(f"Missing {id}/{prop}: {list(data)}")
            obj=data[k]["1k"]["jpg"]
            url=obj["url"]
            if not url.startswith("https://dl.polyhaven.org/"): raise ValueError(url)
            b=get(url)
            if not b.startswith(b"\xff\xd8"): raise ValueError(f"Not JPEG: {url}")
            if obj.get("md5") and hashlib.md5(b).hexdigest()!=obj["md5"]: raise ValueError(f"MD5 mismatch: {url}")
            path=OUT/"assets"/(group+"-"+prop+".jpg")
            path.write_bytes(b)
            manifest.append({"path":str(path.relative_to(OUT)),"url":url,"sha256":hashlib.sha256(b).hexdigest(),"bytes":len(b)})
    (OUT/"assets"/"manifest.json").write_text(json.dumps(manifest,indent=2))
    p=OUT/"renderer.js"
    p.write_text(p.read_text().replace("export const LOCAL = false;","export const LOCAL = true;"))
    for name in ("three.module.js","three.core.js"):
        shutil.copy2(ROOT/"node_modules"/"three"/"build"/name,OUT/"vendor"/name)
    shutil.copy2(ROOT/"node_modules"/"three"/"LICENSE",OUT/"vendor"/"LICENSE-three.txt")
    print(f"Packed {len(manifest)} maps, {sum(i['bytes'] for i in manifest):,} bytes.")
if __name__=="__main__":main()
