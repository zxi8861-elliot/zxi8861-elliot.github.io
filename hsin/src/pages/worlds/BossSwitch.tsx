import { memo } from "react";

// The bevels are drawn in stage coordinates, so the highlights stay aligned
// along each change of plane even at very small sizes.
export const BossSwitch = memo(function BossSwitch({ uid }: { uid: string }) {
  const paint = (name: string) => `url(#${uid}-${name})`;
  const gradient = (name: string, colors: string, vertical = false) => {
    const stops = colors.split(" ");
    return <linearGradient id={uid + "-" + name} x2={vertical ? 0 : 1} y2={vertical ? 1 : 0}>
      {stops.map((color, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={"#" + color} />)}
    </linearGradient>;
  };
  const bolt = "M0 0H92V32H76V64H60V80H119V96H103V112H87V128H71V144H55V160H39V176H23V192H7V208H-9V160H7V128H-48V96H-32V64H-16V32H0Z";
  const rim = "M161 475 Q130 492 171 511 L539 628 Q580 642 613 625 L879 483 Q910 462 869 450 L509 351 Q477 343 451 353Z";
  const top = "M200 226 Q166 244 209 261 L539 360 Q591 375 635 354 L836 246 Q879 221 826 208 L490 119 Q451 108 414 125Z";
  const base = "M294 684 L499 578 Q518 568 543 575 L799 655 Q830 664 808 681 L615 795 Q595 807 568 799 L294 711 Q270 702 294 684Z";
  const ridges = Array.from({length: 8}, (_, i) => i);
  return <>
    <defs>
      {gradient("clear", "99b2cfaf e9feffbd ffffffec b6c8ea52 fffee342 f8d4a892 ffffffe1 91b4db95")}
      {gradient("gold", "d974278f ffe5b686 fffef5f1 ffb55b91 e98e36a3")}
      {gradient("coil", "f6a452ad fff7d6 ffd9879e e993247d", true)}
      {gradient("edge", "c0e1ffcd fffefa adcef695 ffffffde ffdca68f ffffffc3 98bee7cc")}
      {gradient("glass", "88bbe579 ffffffd1 d9e7fa26 fffafa0a fff9eb1a ffc06a25 d2dbef25 ffc58449 fffffff2 94baf77c")}
      {gradient("side", "83abea75 ffffff7a 81a5e72b a7b2d229 ffcb9129 fffed873 97bef84a ffffffc4 fff3cded")}
      {gradient("face", "fffdf9a9 fff4dc55 ffd8934b ffc05b50 ff9e317a ffc15d75 fff0c4b3", true)}
      {gradient("frost", "ffffffea ffffff34 fffae500 fffae500 ffd24aa0", true)}
      {gradient("base", "92afe091 c4deff7b ffffffbe ffd59687 ffffffc7 bbdafe91")}
      {gradient("socket", "fff7e5a5 ffcb8772 ff9e3d91 fff7e590", true)}
      <radialGradient id={uid + "-shine"}>
        <stop stopColor="white"/><stop offset=".16" stopColor="#fffac1" stopOpacity=".94"/>
        <stop offset="1" stopColor="#ffb638" stopOpacity="0"/>
      </radialGradient>
      <g id={uid + "-spark"}>
        <circle r="70" fill={paint("shine")}/>
        <path fill="white" d="M-65 0L-4 -3 0 -44 4 -3 65 0 4 3 0 44 -4 3Z"/>
      </g>
    </defs>
    {/* Switch socket and contact pins */}
    <g strokeLinejoin="round">
      {[457,646,694].map(x => <g transform={`translate(${x} ${x === 457 ? 766 : 777})`} key={x}>
        <path d="M0 0H23V70L15 85H7L0 70Z" fill={paint("gold")} />
        <path d="M7 0V77" stroke="white" strokeWidth="2"/>
      </g>)}
      <path d="M282 695L284 746Q285 758 309 766L567 849Q596 857 618 842L808 731Q820 721 819 704V670Z" fill={paint("base")} stroke="white" strokeWidth="3"/>
      <path d={base} transform="translate(0 32)" fill={paint("socket")} stroke={paint("edge")} strokeWidth="7"/>
      <path d={base} fill={paint("clear")} stroke="#fffbec" strokeWidth="4"/>
      <path d={base} transform="translate(65 65) scale(.88 .9)" fill="#a4694f55" stroke={paint("gold")} strokeWidth="11"/>
      <ellipse cx="551" cy="686" rx="159" ry="72" fill={paint("gold")} stroke="#fff4ce" strokeWidth="3"/>
      <ellipse cx="551" cy="680" rx="137" ry="60" fill="#ce783d63" stroke="#ffc678" strokeWidth="4"/>
      {[[735,689],[591,766],[373,694],[506,598]].map(([x,y]) =>
        <g key={x} transform={`translate(${x} ${y}) scale(1 .52)`}>
          <circle r="23" fill={paint("clear")} stroke="#fff" strokeWidth="3"/>
          <path d="M-13 0H13M0 -13V13" stroke="#34283a" strokeWidth="6"/>
        </g>)}
      {[0,1,2].map(i => <path key={i} d="M668 767v32l31 -19v-31z" transform={`translate(${i*38} ${-i*22})`} fill={paint("clear")} stroke="#ffe7c3" strokeWidth="2"/>)}
    </g>
    <g className="boss-mechanism">
      <path d="M409 338L408 644Q535 748 687 645L684 344Z" fill={paint("clear")}/>
      <path d="M451 401V668Q540 719 638 668V400Z" fill={paint("gold")}/>
      <path d="M490 456V665L544 682V466Z" fill="#ff8e3070"/>
      <path d="M545 467V682L590 656V444Z" fill="#ffb04472"/>
      {ridges.map(i => <g key={i} transform={`translate(0 ${i*33})`} fill="none" strokeLinecap="round">
        <path d="M403 405C407 488 699 492 695 384" stroke="#a778596c" strokeWidth="24"/>
        <path d="M403 405C407 488 699 492 695 384" stroke={paint("clear")} strokeWidth="21"/>
        <path d="M403 400C407 483 699 487 695 379" stroke={paint("edge")} strokeWidth="6"/>
        <path d="M425 434C461 461 553 474 644 443" stroke="#fff9df" strokeWidth="2"/>
      </g>)}
      <path d="M713 437V624L736 646 762 634V420" fill={paint("gold")} stroke="#ffd18a" strokeWidth="4"/>
      <path d="M741 426V598L788 620V665" fill="none" stroke={paint("coil")} strokeWidth="13"/>
    </g>
    <g className="boss-keycap" strokeLinejoin="round">
      <g transform="translate(0 65) scale(1 .77)">
        <path d={rim} fill="#fc64091c" stroke={paint("gold")} strokeWidth="10"/>
        <path d={rim} stroke={paint("edge")} strokeWidth="4" fill="none"/>
        <path d="M183 242L119 506Q113 542 159 555L530 678Q585 698 635 669L906 521Q936 503 922 471L855 223L515 205Z" fill={paint("glass")} fillOpacity=".52" stroke="#fffbef" strokeWidth="6"/>
        <path d="M586 371L588 684Q610 681 635 667L905 519Q931 501 922 472L854 223Z" fill={paint("side")} opacity=".78"/>
        <path d="M181 245L120 509Q114 540 159 555L529 677Q568 690 589 684L586 369Z" fill={paint("glass")} opacity=".72"/>
        <path d="M190 251L147 495Q142 522 175 531L545 650Q589 662 623 643L881 500Q909 483 893 455L847 242" stroke={paint("edge")} strokeWidth="10" fill="none"/>
        <path d="M121 511Q118 541 161 554L537 678Q583 694 631 669L906 518Q932 500 924 480" stroke={paint("clear")} strokeWidth="6" fill="none"/>
        <path d="M132 489L171 293 210 266 152 500ZM529 357L560 369 548 646 522 630ZM593 369L621 356 633 636 606 649ZM750 291L797 271 849 516 782 553Z" fill={paint("frost")} opacity=".83"/>
        <path d="M868 292L919 477Q911 503 882 508L851 264Z" fill="#fff5bf" opacity=".51"/>
        <path d="M188 250L126 507Q122 536 162 550L542 674Q584 687 631 664L901 516" fill="none" stroke="#b1caff" opacity=".76" strokeWidth="3"/>
        <path d="M573 396L572 658M625 385L633 623M844 255L888 459M205 295L156 483" stroke="#fffceb" opacity=".86" strokeWidth="4"/>
      </g>
      <path d="M185 242Q182 275 215 287L540 385Q592 401 644 373L835 267Q862 253 855 222Z" fill={paint("socket")}/>
      <path d={top} fill={paint("face")} stroke={paint("edge")} strokeWidth="12"/>
      <path d={top} transform="translate(37 19) scale(.93 .92)" fill={paint("frost")} stroke="#fff6cf" strokeWidth="4"/>
      <path d="M208 243L429 131Q452 120 486 129L743 200Q427 155 208 243Z" fill="white" opacity=".68"/>
      {/* A recessed pixel lightning bolt on the sloped key face */}
      <g transform="matrix(1 .285 -.85 .46 577 185)">
        <path d={bolt} fill="#bd4a0b" stroke="#e97814" strokeWidth="7"/>
        <path d={bolt} transform="translate(0 -8)" fill="#fffbe4"/>
      </g>
      <path d="M190 253L537 359Q581 373 619 360L838 243" fill="none" stroke="#fff" strokeWidth="4"/>
      <use href={"#"+uid+"-spark"} transform="translate(619 363)"/>
      <use href={"#"+uid+"-spark"} transform="translate(833 215) scale(.8)"/>
      <use href={"#"+uid+"-spark"} transform="translate(891 465) scale(.5)"/>
    </g>
  </>;
});
