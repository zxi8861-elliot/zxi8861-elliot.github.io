import { useEffect, useRef, useState } from "react";
import LuckySnake from "../components/LuckySnake";
import "../styles/studioContact.css";

const publicContacts = [
  { label: "EMAIL", value: "zxi8861@gmail.com", link: "mailto:zxi8861@gmail.com", action: "写邮件" },
  { label: "GITHUB", value: "zxi8861-elliot", link: "https://github.com/zxi8861-elliot", action: "打开 GitHub" },
] as const;

type PublicContact = typeof publicContacts[number]["value"];

async function copyValue(value: PublicContact) {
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

  async function copy(value: PublicContact) {
    const copied = await copyValue(value);
    window.clearTimeout(timer.current);
    setNotice(copied ? "复制成功" : "复制失败，请重试");
    timer.current = window.setTimeout(() => setNotice(""), 1800);
  }

  return (
    <main className="studio-paper studio-contact">
      <h1>
        <span>Let’s talk </span>
        <svg viewBox="0 0 240 60" fill="none" aria-hidden="true" preserveAspectRatio="none">
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M0 30 C60 ${-42 + i * 9} 78 ${102 - i * 9} 135 30 S219 ${20 + i * 10} 240 30`} />
          ))}
        </svg>
        <span>products.</span>
      </h1>
      <ul className="studio-contacts" aria-label="联系方式">
        <li><div className="studio-detail studio-signature"><span>署名</span><strong>HSIN</strong></div></li>
        {publicContacts.map(contact => (
          <li key={contact.label}>
            <button type="button" className="studio-detail" aria-label={`复制${contact.label} ${contact.value}`}
              onClick={() => copy(contact.value)}>
              <span>{contact.label}</span>
              <strong>{contact.value}</strong>
              <span className="studio-duplicate">
                <svg viewBox="0 0 16 16" aria-hidden="true" stroke="currentColor" fill="none" strokeWidth="1.35">
                  <path d="M6 10H2V2h8v4M6 6h8v8H6z"/>
                </svg>
                复制
              </span>
            </button>
            <a href={contact.link} target={contact.label === "GITHUB" ? "_blank" : undefined} rel="noreferrer">
              {contact.action} <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
        <li><div className="studio-detail"><span>手机号</span><strong>1•• •••• ••••</strong></div></li>
        <li><div className="studio-detail"><span>微信号</span><strong>••••••••</strong></div></li>
      </ul>
      <footer>
        <p>可以聊 AI 产品、创意实验与工作流实践，也欢迎作品集反馈。</p>
        <LuckyBreak />
      </footer>
      <div className="studio-notice" role="status">{notice}</div>
    </main>
  );
}
