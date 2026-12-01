// YouTube Studio channel-setup helpers: description, profile picture and banner.
// Open https://studio.youtube.com/channel/<CHANNEL_ID>/editing/profile, keep the file server running
// (uploader/serve.ps1 -Root <folder that holds the PNGs>), paste this file into the page's JavaScript, then:
//   await C.setDescription("Your channel description ...")   -> then click Publish (top right)
//   await C.uploadImage("picture", "channel-art/channel-dp.png")   -> a "Customize picture" crop dialog opens: click Done, then Publish
//   await C.uploadImage("banner",  "channel-art/channel-banner.png") -> "Customize banner art" dialog: click Done, then Publish
// Use a real click (browser tool) for Done and Publish. Reload the page afterwards and check the new image URL / text.
await (async () => {
  const C = {}; window.C = C; const BASE = "http://localhost:8766/";
  C.sleep = ms => new Promise(r => setTimeout(r, ms));
  C.deep = (sel, root = document, acc = []) => { root.querySelectorAll(sel).forEach(e => acc.push(e)); root.querySelectorAll("*").forEach(e => { if (e.shadowRoot) C.deep(sel, e.shadowRoot, acc); }); return acc; };
  C.vis = e => e.getClientRects().length > 0;
  // kind: "picture" | "banner" | "watermark"
  C.uploadImage = async (kind, relPath) => {
    const host = C.deep({ picture: "ytcp-profile-image-upload", banner: "ytcp-banner-upload", watermark: "ytcp-video-watermark-upload" }[kind])[0];
    if (!host) throw new Error("upload component not found: " + kind);
    const inp = C.deep("input[type=file]", host)[0];
    const r = await fetch(BASE + encodeURI(relPath), { targetAddressSpace: "loopback", cache: "no-store" });
    if (!r.ok) throw new Error("fetch " + r.status + " " + relPath);
    const b = await r.blob();
    const dt = new DataTransfer(); dt.items.add(new File([b], relPath.split("/").pop(), { type: "image/png" }));
    inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
    await C.sleep(3500);
    return { bytes: b.size, dialogs: C.deep("tp-yt-paper-dialog,ytcp-dialog").filter(C.vis).map(e => (e.innerText || "").replace(/\s+/g, " ").slice(0, 80)) };
  };
  C.setDescription = async text => {
    const box = C.deep("[contenteditable=true],textarea").filter(C.vis).find(e => /about your channel/i.test(e.getAttribute("aria-label") || e.getAttribute("placeholder") || "")) ||
      C.deep("#description-container [contenteditable=true], ytcp-social-suggestions-textbox [contenteditable=true]").filter(C.vis)[0];
    if (!box) throw new Error("description box not found: click into it with the browser tool and type instead");
    box.focus(); document.execCommand("selectAll", false, null); document.execCommand("insertText", false, text);
    return "typed " + text.length + " chars";
  };
  C.read = () => ({
    description: (C.deep("[contenteditable=true]").filter(C.vis).map(e => e.innerText)[0] || "").slice(0, 300),
    picture: (C.deep("img", C.deep("ytcp-profile-image-upload")[0] || document)[0] || {}).src,
    banner: (C.deep("img", C.deep("ytcp-banner-upload")[0] || document)[0] || {}).src,
  });
  return "channel helpers ready";
})();
