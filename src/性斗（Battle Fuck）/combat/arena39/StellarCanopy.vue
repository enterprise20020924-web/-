<template>
  <svg class="match-arch" viewBox="0 0 390 152" preserveAspectRatio="none" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="canopy-deep" x1=".1" x2=".65" y1="0" y2="1">
        <stop stop-color="#070c19" />
        <stop offset=".65" stop-color="#17253c" />
        <stop offset="1" stop-color="#101a30" />
      </linearGradient>
      <linearGradient id="canopy-edging">
        <stop stop-color="#ad8860" stop-opacity=".25" />
        <stop offset=".24" stop-color="#eac488" />
        <stop offset=".5" stop-color="#fff6d5" />
        <stop offset=".75" stop-color="#e3c592" />
        <stop offset="1" stop-color="#ae986c" stop-opacity=".23" />
      </linearGradient>
      <radialGradient id="canopy-ember">
        <stop stop-color="var(--ember)" stop-opacity=".47" />
        <stop offset="1" stop-color="var(--ember)" stop-opacity="0" />
      </radialGradient>
      <pattern id="constellation-grid" width="31" height="39" patternUnits="userSpaceOnUse">
        <path d="m5 5 2 2-2 2-2-2Z" fill="#edd7ab" />
        <circle cx="20" cy="29" r=".76" fill="#add7ff" />
      </pattern>
    </defs>
    <path fill="url(#canopy-deep)" opacity=".92" d="M0 0H390V120Q195 162 0 120Z" />
    <path fill="url(#constellation-grid)" opacity=".1" d="M0 41H390V119Q195 158 0 119Z" />
    <ellipse fill="url(#canopy-ember)" cx="47" cy="79" rx="106" ry="61" />
    <path d="M0 48Q102 52 179 46L0 109ZM390 100Q343 126 238 132Q337 119 390 80Z" fill="#eacb9e" opacity=".055" />
    <path d="M0 0H390V39Q221 53 0 39Z" fill="#060d1f" opacity=".83" />
    <path d="M0 38Q195 54 390 38" stroke="url(#canopy-edging)" stroke-width=".72" opacity=".82" />
    <path d="M4 122Q195 166 386 122L390 127Q195 174 0 126Z" fill="#0c162b" opacity=".81" />
    <path d="M0 120Q195 162 390 120" stroke="url(#canopy-edging)" stroke-width="1.45" />
    <path d="M12 126Q195 166 378 126" stroke="#e6d7b7" stroke-width="3" stroke-dasharray=".82 5" opacity=".5" />
    <path fill="url(#canopy-edging)" d="M93 136 181 140 195 135 209 140 297 136 207 142 195 149 183 142Z" />
    <path fill="#fffbea" d="M195 133 197 139 206 141 197 143 195 151 193 143 184 141 193 139Z" />
    <path fill="#ffdea5" d="m160 136 4 4-4 3-4-4Zm70 0 4 3-4 4-4-3Z" />
  </svg>
</template>
