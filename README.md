# nabil-alibou.fr

Personal site, served by **GitHub Pages** from the `main` branch (root folder) on the custom domain `nabil-alibou.fr`.

Plain static HTML/CSS/JS: no build step, no framework, no third-party requests (fonts are self-hosted), strict Content-Security-Policy.

```
index.html            Main page (bio card, FR/EN switch)
404.html              Not-found page
CNAME                 Custom domain for GitHub Pages
.nojekyll             Serve files as-is (no Jekyll)
robots.txt, sitemap.xml
favicon.svg
assets/css|js|fonts   Shared styles, language switch, self-hosted fonts (SIL OFL)
mariage-…/            Unlisted wedding page, encrypted (*.enc); key only in the guests' link
tools/build_wedding.py  Encrypts the wedding page from private/ (git-ignored)
```

Preview locally: `python3 -m http.server` then open http://localhost:8000.

## Wedding page

The repository is public, so the wedding page is published **encrypted only**:
`content.enc` and `photo-*.enc` are AES-256-GCM. The key is a random secret that only
exists in the guests' link, after the `#`:

    https://nabil-alibou.fr/mariage-358r4f/#<secret>

Browsers never send the part after `#` to the server, so it is neither in this repository
nor in GitHub's logs. The page decrypts itself in the browser (`unlock.js`) and remembers
the secret on the guest's device. The bare URL without the secret shows only an
"use the link from your invitation" screen.

The plaintext source (`content.html`, `data.json`, `photo.jpg`, `key.txt`) lives in a
separate **private** repository, cloned into `private/` (git-ignored here). To edit:

```bash
git clone <private-repo-url> private
pip install cryptography pillow
python3 tools/build_wedding.py      # re-encrypts with the same key.txt
git add mariage-358r4f && git commit -m "Update wedding page" && git push
```

Never change `key.txt` once invitations are printed: the QR codes contain it.
