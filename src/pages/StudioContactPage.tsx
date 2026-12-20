import { useEffect, useRef, useState } from "react";
import LuckySnake from "../components/LuckySnake";
import "../styles/studioContact.css";

const contacts = [
  { label: "姓名", value: "ZHANG XINYU" },
  { label: "EMAIL", value: "zxi8861@gmail.com", link: "mailto:zxi8861@gmail.com", action: "写邮件" },
  { label: "GITHUB", value: "zxi8861-elliot", link: "https://github.com/zxi8861-elliot", action: "打开 GitHub" },
  { label: "手机号", value: "132-7335-5712", copy: "13273355712" },
  { label: "微信号", value: "zhangxissr" },
];

async function copyValue(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const focused = document.activeElement;
    const field = document.createElement("textarea");
    field.value = value;
    field.readOnly = true;
    field.style.cssText = "position:fixed;inset:0;opacity:0;pointer-events:none";
    document.body.appendChild(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    }
  }
}

function LuckyBreak() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="studio-play" type="button" aria-haspopup="dialog"
        onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
        <svg viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <path d="M0 15h8V3h7v12h7V9M19 3h5" />
        </svg>
        好运游戏 <span aria-hidden="true">↗</span>
      </button>
      <dialog className="studio-game" aria-label="好运游戏" ref={dialog}
        onClose={() => setOpen(false)} onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div>
          <button type="button" className="studio-game-close" onClick={() => dialog.current?.close()}>关闭 ×</button>
          {open && <LuckySnake />}
        </div>
      </dialog>
    </>
  );
}

export function StudioContactPage() {
  const [notice, setNotice] = useState("");
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(value: string) {
    const copied = await copyValue(value);
    window.clearTimeout(timer.current);
    setNotice(copied ? "复制成功" : "复制失败，请重试");
    timer.current = window.setTimeout(() => setNotice(""), 1800);
  }

  return (
    <main className="studio-paper studio-contact">
      <h1 aria-label="Let’s talk products.">
        <svg className="studio-wide-title" viewBox="0 0 1200 148" aria-hidden="true">
          <text x="0" y="143" textLength="1199" lengthAdjust="spacingAndGlyphs">LET’S TALK PRODUCTS.</text>
        </svg>
        <svg className="studio-short-title" viewBox="0 0 600 278" aria-hidden="true">
          <text x="0" y="132" textLength="573" lengthAdjust="spacingAndGlyphs">LET’S TALK</text>
          <text x="20" y="272" textLength="580" lengthAdjust="spacingAndGlyphs">PRODUCTS.</text>
        </svg>
      </h1>
      <ul className="studio-contacts" aria-label="联系方式">
        {contacts.map(contact => (
          <li key={contact.label}>
            <button type="button" aria-label={`复制${contact.label} ${contact.value}`}
              onClick={() => copy(contact.copy ?? contact.value)}>
              <i aria-hidden="true" />
              <span>{contact.label}</span>
              <strong>{contact.value}</strong>
              <span className="studio-duplicate">
                <svg viewBox="0 0 16 16" aria-hidden="true" stroke="currentColor" fill="none" strokeWidth="1.35">
                  <path d="M6 10H2V2h8v4M6 6h8v8H6z"/>
                </svg>
                复制
              </span>
            </button>
            {contact.link && <a href={contact.link} target={contact.action === "写邮件" ? undefined : "_blank"} rel="noreferrer">
              {contact.action} <span aria-hidden="true">↗</span>
            </a>}
          </li>
        ))}
      </ul>
      <footer>
        <p>可以聊 AI 产品、创意实验与工作流实践，也欢迎作品集反馈。</p>
        <LuckyBreak />
      </footer>
      <div className="studio-notice" role="status">{notice}</div>
    </main>
  );
}
