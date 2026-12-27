// A small, self-contained coastal print. No remote image or font requests.
export const coast=`<svg class="coast" viewBox="0 0 800 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#99cbd9"/><stop offset="1" stop-color="#72b1c9"/></linearGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".52" numOctaves="3" stitchTiles="stitch"/></filter>
 <clipPath id="film"><path d="M0 110L95 130 208 148 360 149 800 130V220H0Z"/></clipPath>
 <g id="pine"><path fill="#194762" d="M-1 0l1-36L2 0zM0-46l-4 13 2-1-5 10 3-1-6 10 5-1-7 10L0-9l10 3-6-10 4 1-5-11 3 2-5-12 2 2Z"/></g>
 <g id="sail"><path fill="#fffef5" d="M-2-58Q-9-30-29-8L-2-5ZM1-48L19-6 1-6Z"/><path d="M-3-55v53m-28-1h54l-6 5h-42z" stroke="#315674" stroke-width="1" fill="#214769"/><path fill="#e6794f" d="M1-48L19-6 1-6Z"/></g>
</defs>
<circle cx="610" cy="111" r="43" fill="#ffc27b"/>
<path fill="#fffbef" opacity=".86" d="M490 122h117l-61-2-9-3-16 3zM597 128h80l-29-3-22 2z"/>
<path fill="#c5dfeb" d="M0 130L79 94l31 1 24 12 24-4 26 3 20 9 37-4 49 16 23-3 36 5 31-2 32 11 40-8 18 2 57-20 24 3 48 23 37-8 31-17 38-7 30-16 21 6 25-11 39-7v99H0z"/>
<path fill="#9ec7d9" d="M0 96l37-4 42 3 22 17 30 2 59 16 10-4 49 6 51 10 83 2 25-4 32 2 43-7 26 1 39 7 40-3 29 2 44-10 21-1 39-15 28-4 22-10 29-3v72H0z"/>
<path fill="#72a9c3" d="M578 150l89-8 37-6 24-2 26-8 28-4 18-10v48zM0 127l164 4 114 16 32-3 17 3 29 7H0z"/>
<path d="M0 151H800V220H0Z" fill="url(#water)"/>
<g fill="none" stroke="#e4f3f5" stroke-linecap="round">
 <path d="M219 151h303m-82 3h104m-26-1h130m-290 4h48m-209 5h108m380-5h85m-92 4h26m-384 4h51m-3 25h103m-42 7h64m23-28h91m-24 35h34m-89-22h40m-189 26h38m344-31h60m-142 20h112M114 197h167M60 209h110"/>
 <path stroke-width="2" d="M242 177h42m14 0h9m55 27h13m256-23h51m-167 10h41m191 13h34m-396-34h32m-218 19h30m498-26h9"/>
</g>
<path stroke="#fff1ca" stroke-width="2.1" fill="none" d="M577 152h66m-58 3h32m-18 3h37m-59 4h42m-23 4h39m-30 4h12m-24 4h25m-10 4h24m-43 6h23m-7 8h21m-30 9h12"/>
<use href="#sail" transform="translate(473 175) scale(.87)"/><use href="#sail" transform="translate(338 157) scale(.28)"/>
<path fill="#264f6e" d="M0 98l33 7 37 16 25 3 18 8 30-7 33 10 35 15 11 2 7 6 32 4 8 4-93 2-64 6L0 194z"/>
<path fill="#467997" d="M0 112l69 11 34 11 46-5 47 15 24 10-59-7-59 4-74 16z"/>
<g transform="translate(131 128)">
 <path d="M-11 3l5-58H6L12 3Z" fill="#fffaf0"/><path d="M0 2l1-56h5L12 2Z" fill="#b0cdd7"/>
 <path fill="#ce6146" d="M-8-35l1-12H7l1 12zM-10-10l1-12H9l1 12z"/>
 <path d="M-10-54h20v-4h-20zM-7-58v-12H7v12zM-10-70l10-8 10 8Z" fill="#193e58"/>
 <path fill="#ffdd87" d="M-5-68h4v8h-4zm6 0h4v8H1z"/>
 <path fill="none" stroke="#224865" d="M0-76v-9M-11-56v-6h22v6"/>
 <path d="M-4 3v-8q3-4 6 0v8" fill="#1d4760"/>
</g>
<path fill="#fff9ec" d="M148 120h34v14h-34z"/><path fill="#c65d45" d="M142 121l10-9h24l9 9z"/><path fill="#203f55" d="M152 125h3v5h-3zm9 0h4v7h-4zm12-1h3v5h-3z"/>
<use href="#pine" transform="translate(86 130) scale(1.3)"/><use href="#pine" transform="translate(101 132) scale(.8)"/><use href="#pine" transform="translate(73 129) scale(.9)"/><use href="#pine" transform="translate(52 128) scale(1.7)"/><use href="#pine" transform="translate(30 133) scale(1.3)"/><use href="#pine" transform="translate(10 128) scale(2.2)"/><use href="#pine" transform="translate(188 140) scale(.52)"/>
<path fill="#173f5c" d="M0 108l52 14 13 12 25 6 23 9 10-1 22 8 31-1 37 10-46 2-14 7-28 2-20 8-46 3-20 9-39 2z"/>
<path fill="#365e77" d="M0 125l42 9 32 14-32 1-16 23 9-20-35 18zm73 23l26 13-32 10z"/>
<path fill="#244764" d="M274 64q9-3 16 4 4-10 17-11-13 4-16 15-6-7-17-8zm52-25q7-1 12 4 5-6 13-5-8 1-13 8-5-5-12-7zm-78 5q5-1 9 3 4-5 9-4-6 2-9 7-2-4-9-6z"/>
<rect width="800" height="220" filter="url(#grain)" opacity=".10" style="mix-blend-mode:multiply" clip-path="url(#film)"/>
</svg>`

export const vignette='<svg viewBox="0 0 142 78" aria-hidden="true" class="stamp"><circle cx="105" cy="40" r="17" fill="#ffc484"/><path fill="#c3dfec" d="M3 59l33-3 13-6 15 4 15-3 23 6 13-4 21 4-45 4z"/><path fill="#659fbb" d="M28 59h105l-14 2H39zm-9 5h70l-27 2zm33 6h44l-35 2zM94 65h29l-18 2z"/><path fill="#256194" d="M63 10C61 22 49 42 34 51l29 2z"/><path fill="#e97449" d="M66 23v30l16-3z"/><path fill="#203f63" d="M32 55h54l-6 5H39zM18 25q5-1 9 3 3-6 10-6-5 2-9 9-5-5-10-6zm11-10q4-2 7 1 4-4 7-3-4 1-7 5-4-3-7-3Z"/></svg>'
