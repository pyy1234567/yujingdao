const glyphs={
 sound:'<path d="M3 10v4m4.5-8v12M12 3v18m4.5-13v8M21 10v4" stroke-width="2"/>',
 silent:'<path d="M3 10v4m5-8v12M13 8v8m4-6 5 5m0-5-5 5"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 cards:'<path d="M4.5 19V6.5A2.5 2.5 0 0 1 7 4h11a1 1 0 0 1 1 1v15H7a2.5 2.5 0 1 1 0-5h12M13 4v6l-2-1.5L9 10V4"/>',
 chart:'<path d="M4 18v-5m5 5V6m5 12V9m5 9V3.5" stroke-width="2.6"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="M16.5 7.5 13.7 14 7.5 16.5 10 10z"/>',
 chev:'<path d="m5.5 9 6.5 6.5L18.5 9"/>',
 next:'<path d="m9 6 6 6-6 6"/>',
 external:'<path d="m10 14 4-4m-5.5.7-2 2a4 4 0 0 0 5.7 5.7l2.2-2.2m1.1-2.9 2-2a4 4 0 0 0-5.7-5.7L9.6 7.8"/>',
 book:'<path d="M12 6c-3-2-7-2-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
 vol:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13"/>',
 stop:'<rect fill="currentColor" x="5" y="5" width="14" height="14" rx="4"/>',
 star:'<path d="M11.1 3.7a1 1 0 0 1 1.8 0l2.3 4.7 5.2.7a1 1 0 0 1 .6 1.7l-3.8 3.7.9 5.1a1 1 0 0 1-1.5 1.1L12 18.3l-4.6 2.4a1 1 0 0 1-1.5-1.1l.9-5.1L3 10.8a1 1 0 0 1 .6-1.7l5.2-.7z"/>',
 question:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.7 2.7 0 1 1 4.1 2.3c-1.1.7-1.6 1.2-1.6 2.2M12 16.7h.01"/>',
 swap:'<path d="M20.5 10A8.5 8.5 0 0 0 6 6L3 9m0-5v5h5m-5 5a8.5 8.5 0 0 0 14.5 4l3-3m0 5v-5h-5"/>',
 selected:'<circle cx="12" cy="12" r="10.5" fill="currentColor" stroke="none"/><path d="m7 12 3.3 3.3 6.7-7" stroke="#fff" stroke-width="2.2"/>',
 miss:'<circle cx="12" cy="12" r="10.5" fill="currentColor" stroke="none"/><path d="m8 8 8 8M8 16l8-8" stroke="#fff" stroke-width="2.1"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 light:'<path d="M9.2 17.5C9.2 14.6 5 13.2 5 8.8a7 7 0 1 1 14 0c0 4.4-4.2 5.8-4.2 8.7zM10 21h4M12 17v-6m-2-1 2 2 2-2"/>',
 down:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
 flag:'<path d="M5 21V4q4-2 7 0t7 0v10q-4 2-7 0t-7 0"/>',
 file:'<path d="M14 2.8H6a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 12h8m-8 4h5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>'
}
export function icon(key,size=20){
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[key]+'</svg>'
}
