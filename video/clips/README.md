# Kitchen clips — new text + playful halal sound

Five kitchen clips (IMG_3281–3285): the text the phone editor burned in is removed (`tools/detext.py`: static pixels over
moving food → mask → inpaint), new Lalezar text sits on die-cut plates over the same spot, with emoji stickers, sparkles,
steam, the logo and the mascot. Sound: the clip's own kitchen sound + foley from the launch video's checked, music-free palette.

```bash
npm ci
/root/.studio/bin/python tools/detext.py raw/IMG_3285.MOV clean/IMG_3285.mp4 mask.png   # per clip; copy to public/clean/
/root/.studio/bin/python tools/mix_clips.py
REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell bash tools/render_all.sh
```
The texts live in `src/clips.ts`. Raw and cleaned footage are not kept in the repo.
