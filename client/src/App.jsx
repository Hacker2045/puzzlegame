import { useEffect, useState } from "react";
import { initializeLegacyGame } from "./legacy-game.js";

function getProfileId() {
  let profileId = localStorage.getItem("rpbp_profile");
  if (!profileId) {
    profileId = crypto.randomUUID();
    localStorage.setItem("rpbp_profile", profileId);
  }
  return profileId;
}

export default function App() {
  const [cloudStatus, setCloudStatus] = useState("Connecting to progress storage...");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function prepareGame() {
      const profileId = getProfileId();
      try {
        const response = await fetch(`/api/progress/${encodeURIComponent(profileId)}`);
        if (!response.ok) throw new Error("Progress service is unavailable");
        const { progress } = await response.json();
        if (progress) localStorage.setItem("rpbp_v3", JSON.stringify(progress));
        if (active) setCloudStatus("");
      } catch {
        if (active) {
          setCloudStatus("Database unavailable — your progress stays saved on this device.");
        }
      }

      if (active) {
        initializeLegacyGame();
        setReady(true);
      }
    }

    prepareGame();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {cloudStatus && <div id="cloud-status" role="status">{cloudStatus}</div>}
      {!ready && <div id="loading-status" role="status">Loading puzzle...</div>}
      <div id="app">
        <div id="s1" className="scr on">
          <div className="title splash-title">
            <div className="t1">ART</div>
            <div className="t2">BLOCK</div>
            <div className="t3">PUZZLE</div>
          </div>
          <div id="pbar"><div id="pfill" /></div>
        </div>

        <div id="s2" className="scr">
          <div className="top">
            <button className="noad" data-m="ads" type="button" aria-label="Remove ads"><span>AD</span></button>
            <button className="ib" data-menu type="button" aria-label="Open settings">☰</button>
          </div>
          <div className="mid">
            <div className="title home-title">
              <div className="t1">ART</div>
              <div className="t2">BLOCK</div>
              <div className="t3">PUZZLE</div>
            </div>
          </div>
          <div id="prog">
            <div id="bar"><div id="pf" /><div id="pt">0/8</div></div>
            <div className="bulb">💡<small>x3</small></div>
          </div>
          <div id="bot">
            <button className="round" id="calb" type="button" aria-label="Open calendar">📅</button>
            <button className="big" id="lvbtn" type="button">Level 1</button>
          </div>
        </div>

        <div id="s3" className="scr">
          <div className="top">
            <button className="ib" id="back">←</button>
            <div id="clock"><div id="time">03:00</div><div id="tl" /></div>
            <button className="ib" data-menu type="button" aria-label="Open settings">☰</button>
          </div>
          <div id="info" />
          <div id="wrap"><div id="board" /></div>
          <button id="hintb">💡<span id="hc">3</span></button>
          <div id="start" className="ov">
            <h2>Choose your time ⏱️</h2>
            <p>Tap a time to start. It cannot be changed until you finish or restart this level.</p>
            <div>
              <button className="pill" data-t="180">3 Min</button>
              <button className="pill" data-t="300">5 Min</button>
              <button className="pill" data-t="600">10 Min</button>
            </div>
          </div>
          <div id="msg" className="ov">
            <h2>Well done! 🎉</h2>
            <p id="mp" />
            <button className="pill" id="next">Next Level ▶</button>
          </div>
        </div>

        <div id="bk" />
        <div id="side">
          <header><button id="cl">›</button><b>Settings</b></header>
          <div id="items" />
        </div>
        <div id="modal"><div id="mc" /></div>
        <div id="toast" />
      </div>
    </>
  );
}
