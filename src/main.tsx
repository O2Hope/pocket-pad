import { Touch, pointAt } from "./Touch";
import logo from "../icon.svg";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke, isTauri } from "@tauri-apps/api/core";
import {
  Gamepad2,
  SlidersHorizontal,
  Wifi,
  Settings2,
  ChevronDown,
  Check,
  Plus,
  Trash2,
  RotateCcw,
  HelpCircle,
  ArrowRight,
  MonitorSmartphone,
  Moon,
  Activity,
  Radio,
  Layers,
  Copy,
  X,
  MousePointer2,
  ArrowLeftRight,
} from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@ui-sdk/react/select";
import { MotionConfig, motion } from "motion/react";
import "@fontsource-variable/nunito";
import "@fontsource-variable/nunito-sans";
import { Controller, labels, outputs } from "./Pad";
import "./style.css";

const native = isTauri();
const preset = (position = false) => [
  ...(position ? [1, 0, 11, 10] : [0, 1, 10, 11]),
  9,
  8,
  12,
  13,
  2,
  3,
  15,
  15,
  6,
  7,
  5,
  4,
];
const fresh = (name = "Default") => ({
  name,
  title: "",
  map: preset(),
  touch: labels.map(() => [160, 120]),
  center: [0, 0, 0, 0],
  gain: [1, 1],
  dead: [0.12, 0.12],
  swap: false,
});
const initial = {
  version: 1,
  address: "",
  active: 0,
  profiles: [fresh()],
  layout: "",
};
type Data = typeof initial;
const blank = {
  name: "",
  pad: { bits: 0, axes: [0, 0, 0, 0] },
  target: "",
  enhanced: false,
  confirmed: false,
  paused: false,
  title: "",
  frames: 0,
  error: "",
  device_error: "",
};
const tabs = ["Buttons", "Sticks", "Touch"];
const dialogTitles: Record<string, string> = {
  connect: "Connect your 3DS",
  profiles: "Manage profiles",
  layout: "Choose your button layout",
  help: "Setup guide",
  status: "Connection details",
  pocket: "Pocket Mode",
};
let queue = Promise.resolve();
function App() {
  const [data, set] = useState<Data>(initial),
    [ready, readySet] = useState(false),
    [s, status] = useState(blank),
    [sel, pick] = useState(0),
    [screen, setScreen] = useState(false),
    [tab, view] = useState(0),
    [modal, open] = useState(""),
    [err, error] = useState(""),
    [name, rename] = useState(""),
    [pocket, black] = useState(false),
    [layout, next] = useState(""),
    [ip, address] = useState("");
  const [enhanced, mode] = useState(false),
    [secret, key] = useState("");
  const [closedMenu, confirmClosed] = useState(false);
  const seen = useRef<string | null>(null);
  const p = data.profiles[data.active],
    output = p.map[sel],
    live = !!s.target,
    controller = !!s.name;
  const timer = useRef<number>(0),
    dialog = useRef<HTMLDialogElement>(null),
    asked = useRef(false);
  const report = (e: unknown) => error(String(e));
  function update(part: Partial<Data>) {
    const d = { ...data, ...part };
    set(d);
    const value = JSON.stringify(d);
    if (native) {
      queue = queue
        .then(async () => {
          await invoke("save", { data: value });
          if (part.active !== undefined || part.profiles)
            await invoke("apply", { profile: d.profiles[d.active] });
        })
        .catch(report);
    } else localStorage.setItem("pad", value);
  }
  function edit(change: Partial<typeof p>) {
    update({
      profiles: data.profiles.map((a, i) =>
        i === data.active ? { ...p, ...change } : a,
      ),
    });
  }
  function show(m: string) {
    error("");
    open(m);
    if (m === "connect") {
      address(data.address);
      confirmClosed(false);
    }
    if (!m) key("");
    rename("");
  }
  function choose(i: number) {
    pick(i);
    view(0);
  }
  useEffect(() => {
    (async () => {
      try {
        const d =
          JSON.parse(
            native
              ? await invoke<string>("load")
              : localStorage.getItem("pad") || "null",
          ) ?? initial;
        set(d);
        readySet(true);
      } catch (e) {
        report(e);
      }
    })();
    let busy = false;
    const id = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        if (native) {
          const state = await invoke<typeof blank>("status");
          status(state);
        } else {
          const pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
          status(
            pad
              ? {
                  ...blank,
                  name: pad.id,
                  pad: {
                    bits: pad.buttons
                      .slice(0, 16)
                      .reduce((a, b, i) => a | (Number(b.pressed) << i), 0),
                    axes: [0, 1, 2, 3].map(
                      (i) => (pad.axes[i] || 0) * (i % 2 ? -1 : 1),
                    ),
                  },
                }
              : blank,
          );
        }
      } catch (e) {
        report(e);
      } finally {
        busy = false;
      }
    }, 40);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (ready && controller && !data.layout && !asked.current && !modal) {
      asked.current = true;
      show("layout");
    }
  }, [ready, controller, data.layout, modal]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
    } else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (s.paused) black(false);
  }, [s.paused]);
  useEffect(() => {
    if (!pocket) return;
    if (native) invoke("dim", { enabled: true }).catch(report);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") black(false);
    };
    window.addEventListener("keydown", escape);
    document.querySelector<HTMLButtonElement>(".black button")?.focus();
    let lock: WakeLockSentinel | undefined,
      off = false;
    navigator.wakeLock
      ?.request("screen")
      .then((l) => {
        if (off) l.release();
        else lock = l;
      })
      .catch(() => {});
    const exit = () => {
      if (document.hidden) black(false);
    };
    document.addEventListener("visibilitychange", exit);
    return () => {
      if (native) invoke("dim", { enabled: false }).catch(report);
      window.removeEventListener("keydown", escape);
      clearTimeout(timer.current);
      off = true;
      lock?.release();
      document.removeEventListener("visibilitychange", exit);
    };
  }, [pocket]);
  useEffect(() => {
    if (!live) {
      seen.current = null;
      return;
    }
    if (!ready || !s.confirmed || seen.current === s.title) return;
    seen.current = s.title;
    const index = s.title
      ? data.profiles.findIndex((a) => a.title === s.title)
      : 0;
    if (data.active !== Math.max(0, index))
      update({ active: Math.max(0, index) });
  }, [s.title, s.confirmed, live, ready]);
  async function send() {
    if (!enhanced && !closedMenu) return;
    if (!native) {
      error("Open the installed Pocket Pad app to send to your console.");
      return;
    }
    if (!data.layout) {
      next("connect");
      show("layout");
      return;
    }
    try {
      await queue;
      if (enhanced) {
        await invoke("pair", { address: ip.trim(), profile: p, secret });
        key("");
      } else await invoke("connect", { address: ip.trim(), profile: p });
      update({ address: ip.trim() });
      show("");
    } catch (e) {
      report(e);
    }
  }
  function add(duplicate: boolean) {
    const n = name.trim();
    if (
      !n ||
      data.profiles.some((v) => v.name.toLowerCase() === n.toLowerCase())
    )
      return error("Enter a unique profile name.");
    update({
      active: data.profiles.length,
      profiles: [
        ...data.profiles,
        duplicate
          ? { ...structuredClone(p), name: n, title: "" }
          : { ...fresh(n), map: preset(data.layout === "Positions") },
      ],
    });
    show("");
  }
  const note = err || s.error || s.device_error;
  const panel = (
    <>
      <div className="tabs">
        {tabs.map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => view(i)}>
            {t}
          </button>
        ))}
      </div>
      {tab !== 1 && (
        <div className="pick">
          <span>Controller button</span>
          <select
            aria-label="Controller button"
            value={sel}
            onChange={(e) => pick(+e.target.value)}
          >
            {labels.map((l, i) => (
              <option key={l} value={i}>
                {l}
              </option>
            ))}
          </select>
        </div>
      )}
      {tab === 0 && (
        <>
          <div className="pair">
            <b>{labels[sel]}</b>
            <ArrowRight />
            <strong>{outputs[output]}</strong>
          </div>
          <label>
            Maps to
            <select
              value={output}
              onChange={(e) => {
                let v = +e.target.value;
                edit({ map: p.map.map((a, i) => (i === sel ? v : a)) });
                if (v === 14) view(2);
              }}
            >
              {outputs.map((t, i) => (
                <option value={i} key={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <button className="wide" onClick={() => show("layout")}>
            <ArrowLeftRight />
            Change button layout
          </button>
          <button
            className="flat"
            onClick={() =>
              edit({
                map: p.map.map((a, i) =>
                  i === sel ? preset(data.layout === "Positions")[i] : a,
                ),
              })
            }
          >
            <RotateCcw />
            Reset this button
          </button>
        </>
      )}
      {tab === 1 && (
        <>
          {["Left", "Right"].map((side, i) => (
            <section key={side}>
              <h3>
                {side} stick · {i === Number(p.swap) ? "Circle Pad" : "C-stick"}
              </h3>
              {(["dead", "gain"] as const).map((k) => (
                <label key={k}>
                  {k === "gain" ? "Sensitivity" : "Dead zone"}{" "}
                  <output>{Math.round(p[k][i] * 100)}%</output>
                  <input
                    type="range"
                    min={k === "gain" ? 20 : 0}
                    max={k === "gain" ? 200 : 60}
                    value={Math.round(p[k][i] * 100)}
                    onChange={(e) =>
                      edit({
                        [k]: p[k].map((a, j) =>
                          j === i ? +e.target.value / 100 : a,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </section>
          ))}
          <label className="check">
            <input
              type="checkbox"
              checked={p.swap}
              onChange={() => edit({ swap: !p.swap })}
            />
            Swap sticks
          </label>
          <button
            disabled={!controller}
            onClick={() => edit({ center: s.pad.axes })}
          >
            Calibrate at rest
          </button>
          <button
            className="flat"
            onClick={() =>
              edit({
                center: [0, 0, 0, 0],
                dead: [0.12, 0.12],
                gain: [1, 1],
                swap: false,
              })
            }
          >
            Reset sticks
          </button>
        </>
      )}
      {tab === 2 && (
        <>
          <p>
            Choose a lower-screen point to bind to {labels[sel]}. Hold the
            button to keep touching.
          </p>
          <button
            className="screen"
            aria-label="Bind touch point"
            onClick={(e) => {
              const point = e.detail ? pointAt(e) : [160, 120];
              edit({
                touch: p.touch.map((a, i) => (i === sel ? point : a)),
                map: p.map.map((a, i) => (i === sel ? 14 : a)),
              });
            }}
          >
            {output === 14 && (
              <i
                style={{
                  left: p.touch[sel][0] / 3.2 + "%",
                  top: p.touch[sel][1] / 2.4 + "%",
                }}
              />
            )}
          </button>
          <p>
            {output === 14
              ? "Bound at " + p.touch[sel].join(", ")
              : "No touch assigned"}
          </p>
        </>
      )}
    </>
  );
  return (
    <MotionConfig reducedMotion="user">
      <header inert={pocket}>
        <div className="brand">
          <img src={logo} alt="" />
          Pocket Pad
        </div>
        <div className="tools">
          <Select
            value={String(data.active)}
            onValueChange={(v) => {
              if (v !== null) update({ active: Number(v) });
            }}
          >
            <SelectTrigger className="profile" aria-label="Active profile">
              <Layers />
              {p.name}
              <ChevronDown />
            </SelectTrigger>
            <SelectContent className="menu">
              {data.profiles.map((v, i) => (
                <SelectItem className="item" key={i} value={String(i)}>
                  {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <button title="Manage profiles" onClick={() => show("profiles")}>
            <Settings2 />
          </button>
          <button title="Setup guide" onClick={() => show("help")}>
            <HelpCircle />
          </button>
        </div>
      </header>
      <main inert={pocket}>
        <div className="workspace">
          <div className="stage">
            <div className="title">
              <div>
                <small>
                  <span className={"dot " + (controller ? "on" : "")} />
                  {controller
                    ? "Controller detected"
                    : "Waiting for controller"}
                </small>
                <h1>{s.name || "Controller setup"}</h1>
              </div>
              <button onClick={() => show("status")} title="Connection details">
                <Activity />
              </button>
            </div>
            <div className="tabs" aria-label="Input view">
              <button aria-pressed={!screen} onClick={() => setScreen(false)}>
                Controller
              </button>
              <button aria-pressed={screen} onClick={() => setScreen(true)}>
                Touch screen
              </button>
            </div>
            {screen ? (
              <Touch
                active={live && !s.paused && !modal && !pocket}
                report={report}
              />
            ) : (
              <>
                <div className="illustration">
                  <Controller selected={sel} pick={choose} {...s.pad} />
                </div>
                <div className="tip">
                  <MousePointer2 /> Select a button to change its mapping
                </div>
              </>
            )}
          </div>
          <aside>
            <h2>
              <SlidersHorizontal />
              Control mapping
            </h2>
            {ready && panel}
          </aside>
        </div>
      </main>
      {live && s.paused && (
        <div className="menu-guard" role="status">
          <span>
            <strong>Controller paused.</strong> Exit Rosalina completely with
            the 3DS’s own B button. Then resume.
          </span>
          <button
            onClick={() => invoke("pause", { paused: false }).catch(report)}
          >
            Resume
          </button>
        </div>
      )}
      <footer inert={pocket}>
        <button className="foot" onClick={() => show("status")}>
          <span className={"signal " + (live ? "live" : "")}>
            <Wifi />
          </span>
          <span>
            <strong>
              {s.paused
                ? "Input paused"
                : live
                  ? s.enhanced
                    ? s.confirmed
                      ? "Connected to " + s.target
                      : "Looking for companion…"
                    : "Sending to " + s.target
                  : "3DS disconnected"}
            </strong>
            <small>
              {s.paused
                ? "Use the console buttons"
                : live
                  ? controller
                    ? s.enhanced
                      ? s.confirmed
                        ? s.title || "Receiver ready"
                        : "Check the pairing key and Wi-Fi"
                      : "Verify input on your console"
                    : "Waiting for controller"
                  : data.address || "Connect over local Wi-Fi"}
            </small>
          </span>
        </button>
        <div className="tools">
          {live && !s.paused && (
            <button
              title="Pause before opening Rosalina"
              onClick={() => invoke("pause", { paused: true }).catch(report)}
            >
              Pause
            </button>
          )}
          {!s.paused && (
            <button title="Pocket Mode" onClick={() => show("pocket")}>
              <Moon />
            </button>
          )}
          <button
            className="primary"
            disabled={!ready}
            onClick={() =>
              live ? invoke("stop").catch(report) : show("connect")
            }
          >
            <Radio />
            {live ? "Stop" : "Connect 3DS"}
          </button>
        </div>
      </footer>
      {note && !modal && (
        <button className="warning" onClick={() => show("status")}>
          {note}
        </button>
      )}
      <dialog
        ref={dialog}
        onCancel={() => {
          show("");
          next("");
        }}
      >
        <motion.div
          key={modal}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="row">
            <h2>{dialogTitles[modal]}</h2>
            <button
              title="Close"
              onClick={() => {
                show("");
                next("");
              }}
            >
              <X />
            </button>
          </div>
          {modal === "layout" && (
            <>
              <p>
                Choose how the four face buttons map to the 3DS. This replaces
                their current bindings in {p.name}.
              </p>
              {["Labels", "Positions"].map((t, i) => (
                <button
                  className="choice"
                  key={t}
                  onClick={() => {
                    const map = [...preset(!!i).slice(0, 4), ...p.map.slice(4)];
                    update({
                      layout: t,
                      profiles: data.profiles.map((a, j) =>
                        j === data.active ? { ...p, map } : a,
                      ),
                    });
                    open(layout);
                    next("");
                  }}
                >
                  <span className="diamond">
                    {(i ? "XYAB" : "YXBA").split("").map((a) => (
                      <b key={a}>{a}</b>
                    ))}
                  </span>
                  <span>
                    Match {t.toLowerCase()}
                    <small>
                      {i ? "Xbox B sends 3DS A" : "Xbox A sends 3DS A"}
                    </small>
                  </span>
                  {data.layout === t && <Check />}
                </button>
              ))}
            </>
          )}
          {modal === "connect" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <div className="tabs">
                <button
                  type="button"
                  aria-pressed={!enhanced}
                  onClick={() => mode(false)}
                >
                  Standard
                </button>
                <button
                  type="button"
                  aria-pressed={enhanced}
                  onClick={() => mode(true)}
                >
                  Companion
                </button>
              </div>
              {enhanced ? (
                <>
                  <p>
                    Experimental receiver only. Leave the address blank to try
                    local discovery. Enter the address if your network blocks
                    broadcasts.
                  </p>
                  <label>
                    Pairing key
                    <input
                      type="password"
                      autoComplete="off"
                      required
                      pattern="[a-fA-F0-9]{64}"
                      value={secret}
                      onChange={(e) => key(e.target.value)}
                    />
                  </label>
                </>
              ) : (
                <p>
                  Join the same trusted network. In Rosalina, start
                  InputRedirection after each console restart.
                </p>
              )}
              <label>
                3DS IP address
                <input
                  autoFocus
                  placeholder="192.168.1.42"
                  inputMode="decimal"
                  required={!enhanced}
                  value={ip}
                  onChange={(e) => address(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="flat"
                onClick={() => show("help")}
              >
                Where do I find this?
              </button>
              {!enhanced && (
                <div className="menu-guard setup">
                  <span>
                    Exit Rosalina with <strong>B on the 3DS itself</strong>.
                    Using the controller to exit can freeze the console.
                  </span>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={closedMenu}
                      onChange={(e) => confirmClosed(e.target.checked)}
                      required
                    />
                    Rosalina is closed
                  </label>
                </div>
              )}
              <button
                className="primary wide"
                disabled={!enhanced && !closedMenu}
              >
                <Wifi />
                Start sending
              </button>
            </form>
          )}
          {modal === "help" && (
            <>
              <ol>
                <li>
                  Pair your controller in Bluetooth settings. Press a button to
                  check it here.
                </li>
                <li>Connect both devices to the same trusted network.</li>
                <li>
                  On the 3DS, press <b>L + Down + Select</b> to open Rosalina.
                </li>
                <li>
                  Choose <b>Miscellaneous options → Start InputRedirection</b>.
                  Copy the IP on the bottom screen.
                </li>
                <li>
                  Use <b>B on the 3DS itself</b> until Rosalina closes. Then
                  start sending. Exiting with a controller can freeze the
                  console.
                </li>
                <li>
                  Before reopening Rosalina, choose Pause. Close the menu with
                  the console buttons, then choose Resume.
                </li>
              </ol>
              <button className="primary wide" onClick={() => show("connect")}>
                Enter address
              </button>
            </>
          )}
          {modal === "profiles" && (
            <>
              <p>
                Save a layout for each game. Changes save automatically on this
                device.
              </p>
              {data.active > 0 && (
                <>
                  <p>Linked title · {p.title || "None"}</p>
                  {s.confirmed && s.title && (
                    <button
                      className="wide"
                      onClick={() => {
                        update({
                          profiles: data.profiles.map((a, i) =>
                            i === data.active
                              ? { ...a, title: s.title }
                              : a.title === s.title
                                ? { ...a, title: "" }
                                : a,
                          ),
                        });
                        show("");
                      }}
                    >
                      Link current game to {p.name}
                    </button>
                  )}
                  {p.title && (
                    <button onClick={() => edit({ title: "" })}>
                      Unlink game
                    </button>
                  )}
                </>
              )}
              <label>
                New profile name
                <input
                  value={name}
                  maxLength={28}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <div className="row">
                <button onClick={() => add(true)}>
                  <Copy />
                  Duplicate
                </button>
                <button className="primary" onClick={() => add(false)}>
                  <Plus />
                  Create
                </button>
              </div>
              {data.active !== 0 && (
                <button
                  className="flat"
                  onClick={() => {
                    if (confirm("Delete " + p.name + "?")) {
                      update({
                        profiles: data.profiles.filter(
                          (_, i) => i !== data.active,
                        ),
                        active: 0,
                      });
                      show("");
                    }
                  }}
                >
                  <Trash2 />
                  Delete {p.name}
                </button>
              )}
            </>
          )}
          {modal === "status" && (
            <>
              <p>
                <Gamepad2 /> {s.name || "Pair a controller in system settings."}
              </p>
              <p>
                <MonitorSmartphone />{" "}
                {live
                  ? s.target + " · " + s.frames + " packets sent"
                  : "No active stream"}
              </p>
              {s.enhanced && (
                <p>
                  {s.confirmed
                    ? "Companion responding."
                    : "No recent reply. Verify the key, address and module."}
                </p>
              )}
              <p>
                Standard Luma does not confirm delivery. Check the game for
                input. If a button sticks after losing Wi-Fi, stop
                InputRedirection in Rosalina.
              </p>
              <button onClick={() => show("help")}>Setup guide</button>
            </>
          )}
          {modal === "pocket" && (
            <>
              <p>
                The screen goes black and your phone stays unlocked. Keep the
                app open. Hold the exit button for two seconds to return.
              </p>
              <button
                className="primary wide"
                onClick={() => {
                  show("");
                  black(true);
                }}
              >
                Enter Pocket Mode
              </button>
            </>
          )}
          {note && <p role="alert">{note}</p>}
        </motion.div>
      </dialog>
      {pocket && (
        <div
          className="black"
          onKeyDown={(e) => {
            if (e.key === "Escape") black(false);
          }}
        >
          <button
            autoFocus
            onPointerDown={() =>
              (timer.current = window.setTimeout(() => black(false), 2000))
            }
            onPointerUp={() => clearTimeout(timer.current)}
            onPointerCancel={() => clearTimeout(timer.current)}
            onPointerLeave={() => clearTimeout(timer.current)}
            onClick={(e) => {
              if (!e.detail) black(false);
            }}
          >
            Hold to exit
          </button>
        </div>
      )}
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
