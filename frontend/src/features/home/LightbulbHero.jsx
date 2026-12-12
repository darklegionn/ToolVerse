import './LightbulbHero.css';

const LightbulbHero = () => (
  <div className="lightbulb-scene" aria-hidden="true">
    <div className="lightbulb-aura" />
    <svg
      className="lightbulb-illustration"
      viewBox="0 0 280 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g className="lightbulb-rays" stroke="#FF3030" strokeWidth="5" strokeLinecap="round">
        <path className="lightbulb-ray lightbulb-ray--one" d="M140 18V37" />
        <path className="lightbulb-ray lightbulb-ray--two" d="M52 62L66 76" />
        <path className="lightbulb-ray lightbulb-ray--three" d="M34 115H53" />
        <path className="lightbulb-ray lightbulb-ray--four" d="M52 169L67 157" />
        <path className="lightbulb-ray lightbulb-ray--five" d="M228 62L214 76" />
        <path className="lightbulb-ray lightbulb-ray--six" d="M246 115H227" />
        <path className="lightbulb-ray lightbulb-ray--seven" d="M228 169L213 157" />
      </g>
      <path
        className="lightbulb-outline"
        d="M140 44C101 44 70 75 70 116C70 148 84 168 101 186C112 198 118 209 119 222L161 222C162 209 168 198 179 186C196 168 210 148 210 116C210 75 179 44 140 44Z"
        stroke="#FF3030"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lightbulb-filament"
        d="M124 221L119 157C101 157 101 130 116 127C132 124 138 148 140 157C142 148 148 124 164 127C179 130 179 157 161 157L156 221"
        stroke="#FF3030"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="lightbulb-base"
        d="M119 221C120 226 122 229 122 233L158 233C158 229 160 226 161 221M122 237C133 241 147 241 158 237M124 246C134 250 146 250 156 246M128 255C135 259 145 259 152 255"
        stroke="#FF3030"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

export default LightbulbHero;
