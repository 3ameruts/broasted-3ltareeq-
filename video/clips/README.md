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

## Story versions (out/story/)
Eight clips (IMG_3281–3285, IMG_5412–5414) as tidy stories: a small title at the top (off the food), a small order strip
at the bottom, no mascot. Old captions are removed with `tools/detext2.py` (pixels rebuilt from neighbouring frames aligned by
homography; 98–100% real pixels where the camera moves), or `tools/inpaint_mask.py` + a title over the spot (static camera).
IMG_5412–5414 had music: their sound is replaced by a quiet hot-oil bed. `tools/mix_stories.py` → `tools/render_stories.sh`.
