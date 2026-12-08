import { APP_NAME, APP_TAGLINE, label } from "../engine";
import { Penta } from "../parts/Penta";
import pack from "../../package.json";

const fonts = [
  { name: "Jua", copyright: "Copyright 2018 The BM JUA Project Authors", license: "OFL-Jua.txt" },
  { name: "Gowun Dodum", copyright: "Copyright 2021 The Gowun Dodum Project Authors", license: "OFL-GowunDodum.txt" },
  { name: "Fredoka", copyright: "Copyright 2016 The Fredoka Project Authors", license: "OFL-Fredoka.txt" },
  { name: "Noto Music", copyright: "Copyright 2022 The Noto Project Authors", license: "OFL-NotoMusic.txt" },
];

export function About({ onBack }: { onBack: () => void }) {
  return <section className="pp-extra pp-about" aria-label={label("L-34")}>
    <header className="pp-extra-head">
      <button className="pp-extra-back" type="button" aria-label={label("L-42")} onClick={onBack}>←</button>
      <h1>{label("L-34")}</h1><span aria-hidden="true" />
    </header>
    <div className="pp-extra-main">
      <div className="pp-about-intro">
        <Penta size={96} mood="happy"/>
        <h2>{APP_NAME}</h2>
        <p>{APP_TAGLINE} · v{pack.version}</p>
        <p>만든 이 · 펜타 판다 개발팀</p>
      </div>
      <h2 className="pp-about-subtitle">글꼴과 라이선스</h2>
      <div className="pp-font-list">
        {fonts.map((font) => <article className="pp-font-card" key={font.name}>
          <h3>{font.name}</h3><p>{font.copyright}</p>
          <a href={`/fonts/licenses/${font.license}`} target="_blank" rel="noreferrer">SIL Open Font License 1.1</a>
        </article>)}
      </div>
    </div>
  </section>;
}
export default About;
