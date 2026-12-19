/* Portfolio interactions — minimal, no dependencies */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile nav
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
        toggle.focus();
      }
    });
  }

  // Reveal on scroll
  var reveals = document.querySelectorAll(".reveal");
  if (!reduced && "IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { obs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // Header shadow on scroll (subtle)
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 10) {
      header.style.borderBottomColor = "rgba(232,228,216,0.22)";
    } else {
      header.style.borderBottomColor = "rgba(232,228,216,0.14)";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

// PillOS interactive terminal (browser simulation based on real PillOS shell.c behavior)
(function () {
  "use strict";
  var screen = document.getElementById("term-screen");
  var output = document.getElementById("term-output");
  var input = document.getElementById("term-input");
  if (!screen || !output || !input) return;

  var bootStart = Date.now();
  var history = [];
  var histPos = -1;
  var ledMode = "blink";
  var ledBlinkMs = 500;
  var ledOn = true;
  var tasks = [
    { id: 0, name: "shell",     state: "RUNNING", used: 312, total: 1024 },
    { id: 1, name: "led",       state: "READY",   used: 96,  total: 512  },
    { id: 2, name: "oled",      state: "BLOCKED", used: 184, total: 768  },
    { id: 3, name: "heartbeat", state: "READY",   used: 64,  total: 256  }
  ];

  function uptimeSec() { return Math.floor((Date.now() - bootStart) / 1000); }
  function tickMs() { return (Date.now() - bootStart); }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function line(text, cls) {
    var d = document.createElement("div");
    d.className = "term-line" + (cls ? " " + cls : "");
    d.innerHTML = text;
    output.appendChild(d);
    screen.scrollTop = screen.scrollHeight;
  }
  function plain(text, cls) { line(esc(text), cls); }
  function blank() { line("&nbsp;"); }

  function printPrompt(cmd) {
    line('<span class="term-prompt">pill&gt; </span><span class="term-cmd">' + esc(cmd) + '</span>');
  }

  function boot() {
    plain("PillOS Embedded Console (browser simulation)", "term-white");
    plain("-------------------------------------------", "term-dim");
    plain("[boot] PillOS 1.0.0 starting", "term-dim");
    plain("[boot] core clock: 72 MHz", "term-dim");
    plain("[boot] UART1 console ready (115200 baud, 8N1)", "term-dim");
    plain("[boot] kernel ready (1 ms tick, 10 ms time slice)", "term-dim");
    plain("[boot] shell task created", "term-dim");
    plain("[boot] led task created (PC13, blinking)", "term-dim");
    plain("[boot] no OLED found (optional - continuing without)", "term-dim");
    plain("[boot] oled task created", "term-dim");
    plain("[boot] 4 tasks ready - starting scheduler", "term-dim");
    blank();
    plain("   ____  _ _ _    ___  ____   ___", "term-dim");
    plain("  |  _ \\ (_) | |  / _ \\/ ___| / _ \\", "term-dim");
    plain("  | |_) | | | | | | | \\___ \\| | | |", "term-dim");
    plain("  |  __/ | | | |_| |_| |___) | |_| |", "term-dim");
    plain("  |_|    |_|_|_|  \\___/|____/ \\___/", "term-dim");
    blank();
    plain("PillOS 1.0.0 - tiny OS for STM32 Blue Pill (Cortex-M3 @ 72 MHz)", "term-white");
    plain("Type 'help' for commands. (browser simulation, not real hardware)", "term-dim");
    blank();
  }

  function cmdHelp() {
    plain("commands:");
    var rows = [
      ["about",   "what PillOS is"],
      ["calc",    "calc <expr>  integer calculator"],
      ["clear",   "clear the terminal"],
      ["echo",    "echo <text>"],
      ["help",    "show this list"],
      ["info",    "chip, clocks, build info"],
      ["led",     "led on|off|toggle|blink [ms]"],
      ["mem",     "RAM and stack pool usage"],
      ["monitor", "monitor [--stats]  uptime/tasks/stack stats"],
      ["oled",    "oled on|off  (SSD1306 dashboard)"],
      ["reboot",  "reboot the board"],
      ["tasks",   "list tasks and stack usage"],
      ["uptime",  "how long PillOS has been running"],
      ["version", "print the PillOS version"]
    ];
    rows.forEach(function (r) {
      var name = r[0] + "         ";
      name = name.slice(0, 10);
      plain("  " + name + " " + r[1]);
    });
  }

  function cmdAbout() {
    plain("PillOS 1.0.0 - a tiny preemptive OS for the STM32 Blue Pill");
    plain("Cortex-M3 @ 72 MHz, round-robin kernel, UART shell, static stacks");
    plain("No heap, no init order roulette: what you see is what boots.");
  }

  function cmdInfo() {
    plain("chip      : STM32F103C8T6 (Blue Pill)");
    plain("cpu       : Cortex-M3 @ 72 MHz");
    plain("flash     : 64 KiB @ 0x08000000");
    plain("ram       : 20 KiB @ 0x20000000");
    plain("PillOS    : 1.0.0 (tick 1000 Hz, slice 10 ms)");
    plain("build     : (firmware build timestamp shown on device)");
    plain("uptime    : " + uptimeSec() + " s, tasks: " + tasks.length);
  }

  function cmdTasks() {
    plain("id  name       state     stack used/total (words)");
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      var id = String(t.id) + "   "; id = id.slice(0, 4);
      var nm = (t.name + "          ").slice(0, 11);
      var st = (t.state + "         ").slice(0, 10);
      var used = ("    " + t.used).slice(-5);
      var total = ("" + t.total + "    ").slice(0, 4);
      var mark = (t.name === "shell") ? " *" : "";
      plain(id + nm + st + used + "/" + total + mark);
    }
    plain("* = running now (this shell)");
  }

  function cmdLed(args) {
    if (args.length < 2) {
      plain("led: " + ledMode + ", blink period " + ledBlinkMs + " ms");
      plain("usage: led on|off|toggle|blink [period_ms]");
      return;
    }
    var sub = args[1].toLowerCase();
    if (sub === "on") { ledMode = "on"; plain("led on"); }
    else if (sub === "off") { ledMode = "off"; plain("led off"); }
    else if (sub === "toggle") {
      ledMode = (ledMode === "off") ? "on" : "off";
      plain("led toggled (now " + ledMode + ")");
    } else if (sub === "blink") {
      if (args[2]) {
        var ms = parseInt(args[2], 10);
        if (isNaN(ms) || ms < 20 || ms > 10000) { plain("led: period must be 20..10000 ms"); return; }
        ledBlinkMs = ms;
      }
      ledMode = "blink";
      plain("led blinking every " + ledBlinkMs + " ms");
    } else {
      plain("usage: led on|off|toggle|blink [period_ms]");
    }
  }

  function cmdUptime() {
    var up = uptimeSec();
    var d = Math.floor(up / 86400);
    var h = Math.floor((up % 86400) / 3600);
    var m = Math.floor((up % 3600) / 60);
    var s = up % 60;
    function pad2(n){ return (n<10?"0":"") + n; }
    var ms = tickMs();
    plain("up " + d + "d " + pad2(h) + "h:" + pad2(m) + "m:" + pad2(s) + "s (" + ms + " ms, " + ms + " ticks)");
  }

  function cmdMem() {
    plain("static RAM (.data+.bss, incl. stack pool): 14740 / 20480 bytes (72%)");
    plain("stack pool in use                        : 2560 / 12288 bytes\ntask stacks live here; run 'tasks' for per-task usage");
    plain("free approx (minus heap/stack guard)     : 5740 bytes");
  }

  function cmdMonitor(args) {
    if (args.length >= 2) {
      var opt = args[1].toLowerCase();
      if (opt === "--stats") {
        // detailed one-shot snapshot (default view)
      } else if (opt === "--help" || opt === "-h") {
        plain("usage: monitor [--stats]");
        plain("  monitor --stats  uptime, tasks, states, stack pool, LED");
        return;
      } else {
        plain("monitor: unknown option '" + args[1] + "'");
        plain("usage: monitor [--stats]");
        return;
      }
    }
    var ready = 0, running = 0, blocked = 0;
    var stackUsed = 0, stackTotal = 0;
    for (var i = 0; i < tasks.length; i++) {
      if (tasks[i].state === "READY") ready++;
      else if (tasks[i].state === "RUNNING") running++;
      else if (tasks[i].state === "BLOCKED") blocked++;
      stackUsed += tasks[i].used;
      stackTotal += tasks[i].total;
    }
    var ms = tickMs();
    plain("monitor --stats");
    plain("  uptime : " + uptimeSec() + " s (" + ms + " ms, " + ms + " ticks)");
    plain("  tick   : 1000 Hz, slice 10 ms");
    plain("  tasks  : " + tasks.length + " created, current #0 (shell)");
    plain("  states : ready " + ready + ", running " + running + ", blocked " + blocked);
    plain("  stack  : pool " + stackUsed + " / " + stackTotal + " words used");
    plain("  led    : " + ledMode + ", blink " + ledBlinkMs + " ms");
  }

  function cmdEcho(args) {
    plain(args.slice(1).join(" "));
  }

  // Calculator (mirrors PillOS calc: integer expr with + - * / % parens, unary -)
  function calcEval(expr) {
    var i = 0;
    function skip(){ while(i < expr.length && /\s/.test(expr[i])) i++; }
    function parseExpr(){ var v = parseTerm(); skip(); while(i < expr.length && (expr[i]==='+'||expr[i]==='-')){ var op=expr[i++]; var r=parseTerm(); if(op==='+') v=v+r; else v=v-r; skip(); } return v; }
    function parseTerm(){ var v=parseFactor(); skip(); while(i < expr.length && (expr[i]==='*'||expr[i]==='/'||expr[i]==='%')){ var op=expr[i++]; var r=parseFactor(); if(op==='*') v=v*r; else if(op==='/'){ if(r===0) throw new Error('div'); v=Math.trunc(v/r);} else { if(r===0) throw new Error('div'); v=v%r;} skip(); } return v; }
    function parseFactor(){ skip(); if(expr[i]==='-'){ i++; return -parseFactor(); } if(expr[i]==='+'){ i++; return parseFactor(); } if(expr[i]==='('){ i++; var v=parseExpr(); skip(); if(expr[i]!==')') throw new Error('paren'); i++; return v; } if(i>=expr.length || !/[0-9]/.test(expr[i])) throw new Error('num'); var n=0; while(i<expr.length && /[0-9]/.test(expr[i])){ n=n*10+(expr.charCodeAt(i)-48); i++; } return n; }
    skip();
    var v = parseExpr();
    skip();
    if (i !== expr.length) throw new Error('tail');
    return v | 0;
  }
  function cmdCalc(args) {
    if (args.length < 2) { plain("usage: calc <expression>   e.g. calc (2+3)*4-10/3"); return; }
    var expr = args.slice(1).join(" ");
    try {
      var r = calcEval(expr);
      var hex = (r >>> 0).toString(16).toUpperCase();
      while (hex.length < 8) hex = "0" + hex;
      plain("= " + r + "  (0x" + hex + ")");
    } catch (e) {
      plain("calc: error (bad syntax or division by zero)");
    }
  }

  function cmdReboot() {
    plain("rebooting...");
    setTimeout(function () {
      output.innerHTML = "";
      bootStart = Date.now();
      ledMode = "blink"; ledBlinkMs = 500;
      boot();
    }, 500);
  }

  function cmdOled(args) {
    if (args.length >= 2) {
      var s = args[1].toLowerCase();
      if (s !== "on" && s !== "off") { plain("usage: oled on|off"); return; }
      plain("oled: no display detected on PB6/PB7 (SCL/SDA, addr 0x3C)");
      plain("wiring: VCC->3.3V, GND->GND, SCL->PB6, SDA->PB7");
      plain("(browser simulation: OLED hardware not present)");
      return;
    }
    plain("oled: no display detected on PB6/PB7 (SCL/SDA, addr 0x3C)");
    plain("wiring: VCC->3.3V, GND->GND, SCL->PB6, SDA->PB7");
  }

  function execute(raw) {
    var cmd = raw.trim();
    printPrompt(raw);
    if (!cmd) return;
    history.push(cmd);
    if (history.length > 50) history.shift();
    histPos = -1;
    var args = cmd.split(/\s+/);
    var name = args[0].toLowerCase();
    switch (name) {
      case "help": cmdHelp(); break;
      case "about": cmdAbout(); break;
      case "version": cmdAbout(); break;
      case "info": cmdInfo(); break;
      case "tasks": cmdTasks(); break;
      case "led": cmdLed(args); break;
      case "uptime": cmdUptime(); break;
      case "mem": cmdMem(); break;
      case "monitor": cmdMonitor(args); break;
      case "echo": cmdEcho(args); break;
      case "calc": cmdCalc(args); break;
      case "clear": output.innerHTML = ""; break;
      case "reboot": cmdReboot(); break;
      case "oled": cmdOled(args); break;
      default:
        plain(name + ": command not found (try 'help')");
    }
  }

  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      var v = input.value;
      input.value = "";
      execute(v);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;
      if (histPos < 0) histPos = history.length - 1;
      else if (histPos > 0) histPos--;
      input.value = history[histPos] || "";
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histPos < 0) return;
      histPos++;
      if (histPos >= history.length) { histPos = -1; input.value = ""; }
      else input.value = history[histPos] || "";
    } else if (e.key === "Tab") {
      e.preventDefault();
      // simple completion for first word
      var v = input.value;
      if (v.indexOf(" ") !== -1) return;
      var cmds = ["about","calc","clear","echo","help","info","led","mem","monitor","oled","reboot","tasks","uptime","version"];
      var matches = cmds.filter(function(c){ return c.indexOf(v) === 0; });
      if (matches.length === 1) input.value = matches[0] + " ";
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      output.innerHTML = "";
    }
  });

  // click on screen focuses input
  screen.addEventListener("click", function () { input.focus(); });

  // example command chips
  document.querySelectorAll(".term-chip[data-cmd]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cmd = btn.getAttribute("data-cmd") || "";
      input.value = "";
      execute(cmd);
      input.focus();
    });
  });

  boot();
})();
