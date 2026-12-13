(() => {
  const section = document.querySelector(".tech-stack");
  const field = section?.querySelector("[data-capsule-field]");
  if (!field || !window.TECH_DATA) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const brands = {
    HTML: ["html5", "e34f26"],
    CSS: ["css", "663399"],
    JavaScript: ["javascript", "e4bf2d"],
    TypeScript: ["typescript", "3178c6"],
    React: ["react", "61dafb"],
    "Next.js": ["nextdotjs", "555555"],
    "Tailwind CSS": ["tailwindcss", "06b6d4"],
    Vite: ["vite", "bd34fe"],
    Flutter: ["flutter", "02569b"],
    Dart: ["dart", "0175c2"],
    GetX: ["", "9b59b6"],
    "React Native": ["react", "61dafb"],
    Kotlin: ["kotlin", "7f52ff"],
    Android: ["android", "3ddc84"],
    Swift: ["swift", "f05138"],
    Expo: ["expo", "555555"],
    "Node.js": ["nodedotjs", "5fa04e"],
    Express: ["express", "777777"],
    Laravel: ["laravel", "ff2d20"],
    PHP: ["php", "777bb4"],
    Python: ["python", "3776ab"],
    "REST API": ["", "d99c45"],
    GraphQL: ["graphql", "e10098"],
    Firebase: ["firebase", "efb72b"],
    Supabase: ["supabase", "3ecf8e"],
    PostgreSQL: ["postgresql", "4169e1"],
    MySQL: ["mysql", "4479a1"],
    MongoDB: ["mongodb", "47a248"],
    SQLite: ["sqlite", "48a9dc"],
    Firestore: ["firebase", "efb72b"],
    Prisma: ["prisma", "65a9b5"],
    SQL: ["", "e59b45"],
    Git: ["git", "f05032"],
    GitHub: ["github", "666666"],
    Docker: ["docker", "2496ed"],
    Linux: ["linux", "d5b12b"],
    Vercel: ["vercel", "666666"],
    Postman: ["postman", "ff6c37"],
    Figma: ["figma", "f24e1e"],
    Playwright: ["playwright", "2ead33"],
  };
  const notes = {
    frontend: "Building clear, resilient interfaces for the web.",
    mobile: "Creating approachable experiences for mobile screens.",
    backend: "Supporting dependable application logic and services.",
    database: "Keeping application data structured and accessible.",
    tools: "Helping the development workflow stay reliable.",
  };
  const entries = Object.entries(window.TECH_DATA).flatMap(
    ([category, names]) => names.map((name) => ({ category, name })),
  );
  const selected = entries.filter(
    (entry) => !["Expo", "SQL"].includes(entry.name),
  );
  const filters = [...section.querySelectorAll("[data-tech-filter]")];
  const drop = section.querySelector("[data-capsule-drop]");
  let active = "",
    projects = [],
    current = entries.find((item) => item.name === "TypeScript") || entries[0],
    physics,
    visible = false;
  const initials = (name) =>
    name
      .replace(/[^a-z0-9 ]/gi, "")
      .split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  const logo = (item, container) => {
    const isDrop = container.classList.contains("capsule-drop");
    if (!isDrop) container.replaceChildren();
    const useBadge =
      container.classList.contains("capsule-ball") ||
      container.classList.contains("collector-token") ||
      isDrop;
    const host = useBadge ? document.createElement("span") : container;
    if (useBadge) {
      host.className = "capsule-inner-badge";
      container.append(host);
    }
    const fallback = document.createElement("span");
    fallback.className = "ball-fallback";
    fallback.textContent = initials(item.name);
    host.append(fallback);
    const [slug, color] = brands[item.name] || ["", "8bb79b"];
    if (slug) {
      const img = document.createElement("img");
      img.alt = "";
      img.draggable = false;
      img.src = `https://cdn.simpleicons.org/${slug}/${color}`;
      img.onload = () => host.classList.add("has-logo");
      img.onerror = () => img.remove();
      host.append(img);
    }
  };
  const deck = section.querySelector("[data-decoder-card]");
  const ruler = section.querySelector(".decoder-ruler");
  const indicator = section.querySelector(".decoder-switch-indicator");
  const tray = section.querySelector("[data-collector-slots]");
  const collected = [];
  let decodeFrame = 0;
  const renderCard = (item) => {
    cancelAnimationFrame(decodeFrame);
    current = item;
    const brandHex = brandCapsuleMap[item.name] || `#${(brands[item.name] || ["", "2B6CB0"])[1]}`;
    section.style.setProperty("--arcade-brand-glow", brandHex);
    deck.style.setProperty(
      "--tech-color",
      `#${(brands[item.name] || ["", "8bb79b"])[1]}`,
    );
    section.querySelector("[data-card-name]").textContent = item.name;
    section.querySelector("[data-card-category]").textContent =
      item.category.toUpperCase();
    section.querySelector("[data-card-note]").textContent =
      item.name === "TypeScript"
        ? "Typed foundations for dependable interfaces."
        : notes[item.category];
    section.querySelector("[data-card-number]").textContent = String(
      entries.indexOf(item) + 1,
    ).padStart(2, "0");
    const matches = projects.filter((project) =>
      project.tags?.some(
        (tag) => tag.toLowerCase() === item.name.toLowerCase(),
      ),
    );
    section.querySelector("[data-card-projects]").textContent = matches.length
      ? matches.map((project) => project.title).join(" / ")
      : "Core stack";
    const target = section.querySelector("[data-card-logo]");
    target.classList.remove("has-logo");
    logo(item, target);
  };
  const moveIndicator = () => {
    const button = filters.find(
      (filter) => filter.getAttribute("aria-pressed") === "true",
    );
    if (!button) return;
    indicator.style.width = `${button.offsetWidth}px`;
    indicator.style.transform = `translateX(${button.offsetLeft}px)`;
  };
  const updateFilters = () => {
    moveIndicator();
  };
  const inspect = (item, opened = false) => {
    renderCard(item);
    section.querySelector("[data-decoder-announcement]").textContent =
      `${item.name}, ${item.category}. ${section.querySelector("[data-card-note]").textContent}`;
    if (reduced) return;
    deck.classList.remove("is-opening", "is-inspecting");
    ruler.classList.remove("is-pulsing");
    void deck.offsetWidth;
    deck.classList.add(opened ? "is-opening" : "is-inspecting");
    if (opened) ruler.classList.add("is-pulsing");
    const nodes = [section.querySelector("[data-card-name]")];
    const texts = nodes.map((node) => node.textContent);
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const start = performance.now() + (opened ? 220 : 0);
    const tick = (now) => {
      const progress = Math.max(0, Math.min(1, (now - start) / 380));
      nodes.forEach((node, index) => {
        node.textContent = [...texts[index]]
          .map((char, i) =>
            char === " " || i / texts[index].length < progress
              ? char
              : chars[Math.floor(Math.random() * chars.length)],
          )
          .join("");
      });
      if (progress < 1) decodeFrame = requestAnimationFrame(tick);
    };
    decodeFrame = requestAnimationFrame(tick);
  };
  const collect = (item) => {
    collected.push(item);
    section.querySelector("[data-collected-count]").textContent =
      `COLLECTED // ${String(collected.length).padStart(2, "0")} OF ${selected.length}`;
    tray.replaceChildren();
    collected.forEach((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "collector-token";
      button.setAttribute("aria-label", `Inspect ${entry.name}`);
      button.style.setProperty(
        "--token-color",
        brandCapsuleMap[entry.name] ||
          `#${(brands[entry.name] || ["", "8bb79b"])[1]}`,
      );
      logo(entry, button);
      button.addEventListener("click", () => inspect(entry));
      button.style.setProperty(
        "--pin-rotation",
        `${[-8, 5, -3, 8, -6, 3, -4, 7, -2][index % 9]}deg`,
      );
      if (index === collected.length - 1) button.classList.add("is-new");
      tray.append(button);
    });
  };
  new ResizeObserver(moveIndicator).observe(
    section.querySelector(".capsule-filters"),
  );
  const aboutSection = document.querySelector("#about");
  const updateArcadeAtmosphere = () => {
    if (reduced) {
      section.style.setProperty("--arcade-progress", "1");
      section.style.setProperty("--shutter-open", "0.35");
      return;
    }
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const raw = (vh - rect.top) / (vh * 0.72);
    const progress = Math.max(0.15, Math.min(1, raw));
    const shutterOpen = Math.max(0, Math.min(1, (vh * 0.88 - rect.top) / (vh * 0.65)));
    section.style.setProperty("--arcade-progress", progress.toFixed(3));
    section.style.setProperty("--shutter-open", shutterOpen.toFixed(3));
    if (aboutSection) {
      aboutSection.classList.toggle("is-arcade-dimmed", rect.top < vh * 0.42 && rect.bottom > vh * 0.25);
    }
  };
  let arcadeTick = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (!arcadeTick) {
        arcadeTick = requestAnimationFrame(() => {
          arcadeTick = 0;
          updateArcadeAtmosphere();
        });
      }
    },
    { passive: true },
  );
  updateArcadeAtmosphere();
  const brandCapsuleMap = {
    TypeScript: "#2B6CB0",
    React: "#1D8FE1",
    Flutter: "#0C74C4",
    Dart: "#0B6BB5",
    Docker: "#1F7CD6",
    "Tailwind CSS": "#0D94A8",
    "React Native": "#1D8FE1",
    SQLite: "#2B82B8",
    MySQL: "#326B96",
    Python: "#2E6FA3",
    Vue: "#2E9E6B",
    "Node.js": "#478C45",
    Android: "#2CA866",
    MongoDB: "#378F44",
    Supabase: "#28A870",
    Playwright: "#2B9348",
    HTML: "#D94B2B",
    Swift: "#E35336",
    Laravel: "#E03B2A",
    Firebase: "#D9821E",
    Firestore: "#D9821E",
    Git: "#DF4E2E",
    Postman: "#E6632E",
    Figma: "#E04927",
    GraphQL: "#C9287F",
    JavaScript: "#D4A822",
    Linux: "#C9A227",
    "REST API": "#C98C2B",
    CSS: "#6642A8",
    Vite: "#8A3FE0",
    PostgreSQL: "#435EC9",
    Kotlin: "#6F4AE0",
    GetX: "#854AB0",
    PHP: "#6B6FA8",
    "Next.js": "#394240",
    Prisma: "#4A7B85",
    GitHub: "#3C4644",
    Express: "#4B5452",
    Vercel: "#3B4341",
  };
  const balls = selected.map((item) => {
    const ball = document.createElement("button");
    ball.type = "button";
    ball.className = "capsule-ball";
    ball.dataset.category = item.category;
    ball.setAttribute("aria-label", `Open ${item.name} capsule`);
    ball.style.setProperty(
      "--ball-color",
      brandCapsuleMap[item.name] ||
        `#${(brands[item.name] || ["", "3c9a69"])[1]}`,
    );
    logo(item, ball);
    field.append(ball);
    return { item, ball };
  });
  renderCard(current);
  fetch("data/projects.fallback.json")
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      projects =
        data?.projects?.filter((project) => project.is_published) || [];
      renderCard(current);
    })
    .catch(() => {});
  const control = section.querySelector("[data-dispense]");
  const status = section.querySelector("[data-machine-status]");
  const updateMachine = () => {
    const pool = balls.filter(
      ({ item }) => !active || item.category === active,
    );
    section.querySelector("[data-capsule-count]").textContent =
      `${balls.length} / ${selected.length} IN DOME`;
    section.querySelector("[data-chute-status]").textContent = balls.length
      ? "YOUR TECH AWAITS"
      : "DOME EMPTY — REFRESH TO REFILL";
    control.disabled = !pool.length;
    status.textContent = !balls.length
      ? "Refresh to refill the machine."
      : !pool.length
        ? "No capsules left in this category. Choose another."
        : "";
  };
  const nudgeLastToken = () => {
    const prev = tray.querySelector(".collector-token:last-child");
    if (!prev) return;
    prev.classList.remove("is-nudged");
    void prev.offsetWidth;
    prev.classList.add("is-nudged");
    setTimeout(() => prev.classList.remove("is-nudged"), 240);
  };
  const rollToTray = (item, colorHex) => {
    if (reduced) {
      collect(item);
      return;
    }
    const chute = section.querySelector(".capsule-chute");
    const base = section.querySelector(".capsule-machine-base");
    const chuteRect = chute?.getBoundingClientRect();
    const trayRect = tray.getBoundingClientRect();
    if (!chuteRect || !trayRect) {
      collect(item);
      return;
    }
    const startX = chuteRect.left + chuteRect.width * 0.5;
    const startY = chuteRect.top + chuteRect.height * 0.45;
    const tokens = tray.querySelectorAll(".collector-token");
    let endX = trayRect.left + 28;
    let endY = trayRect.top + 32;
    if (tokens.length > 0) {
      const lastRect = tokens[tokens.length - 1].getBoundingClientRect();
      endX = lastRect.right + 18;
      endY = lastRect.top + lastRect.height * 0.5;
      if (endX > trayRect.right - 24) {
        endX = trayRect.left + 28;
        endY = lastRect.bottom + 26;
      }
    }
    const stackedMobile = trayRect.bottom < chuteRect.top || window.innerWidth < 900;
    const floorY = stackedMobile
      ? startY + 28
      : Math.max(startY + 46, (base?.getBoundingClientRect().bottom || startY + 70) + 12);

    const roller = document.createElement("div");
    roller.className = "rolling-capsule";
    roller.setAttribute("aria-hidden", "true");
    roller.style.setProperty("--token-color", colorHex);
    logo(item, roller);
    document.body.append(roller);
    const badge = roller.querySelector(".capsule-inner-badge");

    const dxTotal = endX - startX;
    const signX = dxTotal === 0 ? 0 : Math.sign(dxTotal);
    const chuteDropX = stackedMobile ? startX : startX + signX * Math.min(72, Math.abs(dxTotal) * 0.2);

    // Balanced 3-stage C1 velocity curve over 1850ms:
    // Stage 1 (0..32%): gentle chute pickup | Stage 2 (32..72%): steady track roll | Stage 3 (72..100%): smooth settle
    const evalCurve = (t) => {
      if (t <= 0.32) {
        const u = t / 0.32;
        return 0.232 * u * u;
      }
      if (t <= 0.72) {
        const u = (t - 0.32) / 0.4;
        return 0.232 + 0.58 * u;
      }
      const u = (t - 0.72) / 0.28;
      return 0.812 + 0.188 * (1 - Math.pow(1 - u, 2.16));
    };

    const totalMs = 1850;
    const t0 = performance.now();
    let settled = false;

    const frame = (now) => {
      const raw = Math.min(1, (now - t0) / totalMs);
      if (raw < 1) {
        const s = evalCurve(raw);
        let x, y;
        if (s <= 0.232) {
          // Stage 1: controlled downward-left descent along the angled exit chute
          const u = s / 0.232;
          x = startX + (chuteDropX - startX) * (u * u);
          y = startY + (floorY - startY) * u;
        } else {
          // Stage 2 & 3: smooth roll along floor track to the COLLECTED tray
          const u = (s - 0.232) / 0.768;
          x = chuteDropX + (endX - chuteDropX) * u;
          y = floorY + (endY - floorY) * u;
        }
        const angleDeg = ((x - startX) / 24) * (180 / Math.PI);
        roller.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${angleDeg.toFixed(1)}deg)`;
        if (badge) {
          badge.style.setProperty("--badge-counter-rot", `${(-angleDeg).toFixed(1)}deg`);
        }
        requestAnimationFrame(frame);
        return;
      }
      if (!settled) {
        settled = true;
        roller.remove();
        nudgeLastToken();
        collect(item);
      }
    };
    requestAnimationFrame(frame);
  };
  const dispense = (entry) => {
    const index = balls.indexOf(entry);
    if (index < 0 || (active && entry.item.category !== active)) return;
    balls.splice(index, 1);
    physics?.remove(entry);
    entry.ball.remove();
    if (!physics) layoutStatic();
    updateMachine();
    const ballColor = entry.ball.style.getPropertyValue("--ball-color");
    const machine = section.querySelector(".capsule-machine");
    if (machine && !reduced) {
      machine.classList.remove("is-dispensing");
      void machine.offsetWidth;
      machine.classList.add("is-dispensing");
      setTimeout(() => machine.classList.remove("is-dispensing"), 750);
    }
    inspect(entry.item, false);
    rollToTray(entry.item, ballColor);
    updateFilters();
  };
  filters.forEach((button) =>
    button.addEventListener("click", () => {
      active = button.dataset.techFilter;
      filters.forEach((filter) =>
        filter.setAttribute("aria-pressed", String(filter === button)),
      );
      balls.forEach(({ item, ball }) =>
        ball.classList.toggle(
          "is-dimmed",
          Boolean(active && item.category !== active),
        ),
      );
      updateMachine();
      moveIndicator();
    }),
  );
  const lever = section.querySelector("[data-lever]");
  let leverPointer = null,
    suppressLeverClick = false,
    leverTimer = 0;
  const setLever = (value) =>
    lever.style.setProperty("--lever-pull", String(value));
  const returnLever = () => {
    lever.classList.add("is-returning");
    setLever(0);
  };
  const triggerLever = (animate) => {
    const pool = balls.filter(
      ({ item }) => !active || item.category === active,
    );
    if (!pool.length) return;
    clearTimeout(leverTimer);
    if (animate && !reduced) {
      lever.classList.add("is-returning");
      setLever(1);
      leverTimer = setTimeout(() => {
        const remaining = balls.filter(
          ({ item }) => !active || item.category === active,
        );
        if (remaining.length)
          dispense(remaining[Math.floor(Math.random() * remaining.length)]);
        returnLever();
      }, 280);
    } else {
      dispense(pool[Math.floor(Math.random() * pool.length)]);
      returnLever();
    }
  };
  control.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || control.disabled) return;
    clearTimeout(leverTimer);
    suppressLeverClick = false;
    lever.classList.remove("is-returning");
    leverPointer = { id: event.pointerId, startY: event.clientY, moved: false };
    control.setPointerCapture(event.pointerId);
  });
  control.addEventListener("pointermove", (event) => {
    if (!leverPointer || event.pointerId !== leverPointer.id) return;
    const distance = Math.max(0, event.clientY - leverPointer.startY);
    if (distance > 5) leverPointer.moved = true;
    setLever(Math.min(1, distance / 68));
  });
  const finishLever = (event) => {
    if (!leverPointer || event.pointerId !== leverPointer.id) return;
    const moved = leverPointer.moved;
    leverPointer = null;
    if (event.type === "pointerup" && moved) {
      suppressLeverClick = true;
      triggerLever(false);
    } else if (event.type !== "pointerup") returnLever();
  };
  control.addEventListener("pointerup", finishLever);
  control.addEventListener("pointercancel", finishLever);
  control.addEventListener("lostpointercapture", finishLever);
  control.addEventListener("click", (event) => {
    if (suppressLeverClick && event.detail !== 0) {
      suppressLeverClick = false;
      return;
    }
    triggerLever(true);
  });
  const dispenseBall = (entry) => {
    if (!entry || (active && entry.item.category !== active)) return;
    if (!reduced) {
      lever.classList.add("is-returning");
      setLever(1);
      clearTimeout(leverTimer);
      leverTimer = setTimeout(returnLever, 280);
    }
    dispense(entry);
  };
  balls.forEach((entry) =>
    entry.ball.addEventListener("click", () => {
      if (!entry.ball.dataset.dragged) dispenseBall(entry);
      delete entry.ball.dataset.dragged;
    }),
  );
  updateMachine();
  updateFilters();
  section
    .querySelector("[data-stir]")
    .addEventListener("click", () => physics?.stir());
  const layoutStatic = () => {
    const width = field.clientWidth,
      height = field.clientHeight,
      size = Math.min(76, Math.max(38, (width - 24) / 6));
    field.style.setProperty("--ball-size", `${size}px`);
    const cols = Math.max(4, Math.floor((width - 20) / size));
    balls.forEach(({ ball }, index) => {
      const row = Math.floor(index / cols),
        col = index % cols;
      ball.style.transform = `translate3d(${(width - cols * size) / 2 + col * size}px,${height - size * (row + 1) - 8}px,0)`;
    });
  };
  layoutStatic();
  const initPhysics = () => {
    if (!window.Matter || reduced || physics) return;
    const { Engine, Bodies, Body, Composite } = window.Matter;
    const engine = Engine.create();
    engine.gravity.y = 0.7;
    let width,
      height,
      radius,
      walls = [],
      raf = 0,
      last = 0;
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const bounds = () => {
      width = field.clientWidth;
      height = field.clientHeight;
      radius = Math.min(76, Math.max(38, (width - 24) / 6)) / 2;
      field.style.setProperty("--ball-size", `${radius * 2}px`);
      walls.forEach((wall) => Composite.remove(engine.world, wall));
      const wall = (x, y, w, h, angle = 0) =>
        Bodies.rectangle(x, y, w, h, {
          isStatic: true,
          angle,
          restitution: 0.9,
        });
      walls = [
        wall(width / 2, height + 20, width + 80, 40),
        wall(-20, height / 2, 40, height + 80),
        wall(width + 20, height / 2, 40, height + 80),
        wall(width / 2, -20, width, 40),
        wall(27, 32, 40, 145, Math.PI / 4),
        wall(width - 27, 32, 40, 145, -Math.PI / 4),
      ];
      Composite.add(engine.world, walls);
      balls.forEach(({ body }) => {
        if (body) {
          Body.scale(
            body,
            radius / body.circleRadius,
            radius / body.circleRadius,
          );
          Body.setPosition(body, {
            x: clamp(body.position.x, radius, width - radius),
            y: clamp(body.position.y, radius, height - radius),
          });
        }
      });
    };
    bounds();
    balls.forEach((entry, index) => {
      const cols = Math.max(4, Math.floor((width - 20) / (radius * 2)));
      const body = Bodies.circle(
        radius + 10 + (index % cols) * radius * 2,
        height - radius - 8 - Math.floor(index / cols) * radius * 2,
        radius,
        { restitution: 0.85, friction: 0.03, frictionAir: 0.008 },
      );
      entry.body = body;
      Composite.add(engine.world, body);
    });
    let pointer = null;
    field.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      pointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        target: event.target,
      };
      field.setPointerCapture(event.pointerId);
    });
    field.addEventListener("pointermove", (event) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const rect = field.getBoundingClientRect(),
        x = event.clientX - rect.left,
        y = event.clientY - rect.top;
      const dx = event.clientX - pointer.x,
        dy = event.clientY - pointer.y;
      if (
        Math.hypot(
          event.clientX - pointer.startX,
          event.clientY - pointer.startY,
        ) > 5
      ) {
        const target = pointer.target.closest(".capsule-ball");
        if (target) target.dataset.dragged = "true";
      }
      balls.forEach(({ body }) => {
        const distance = Math.hypot(body.position.x - x, body.position.y - y);
        if (distance < radius * 2.5)
          Body.setVelocity(body, {
            x: clamp(body.velocity.x + dx * 0.4, -12, 12),
            y: clamp(body.velocity.y + dy * 0.4, -12, 12),
          });
      });
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });
    const finish = (event) => {
      if (pointer?.id === event.pointerId) {
        const target = pointer.target.closest(".capsule-ball");
        const dragged = target?.dataset.dragged;
        if (target && !dragged && event.type === "pointerup")
          dispenseBall(balls.find((entry) => entry.ball === target));
        if (target && dragged)
          setTimeout(() => delete target.dataset.dragged, 0);
        pointer = null;
      }
    };
    field.addEventListener("pointerup", finish);
    field.addEventListener("pointercancel", finish);
    const frame = (now) => {
      if (!visible || document.hidden) {
        raf = 0;
        return;
      }
      Engine.update(engine, Math.min(24, now - last || 16.67));
      last = now;
      balls.forEach(({ ball, body }) => {
        let x = clamp(body.position.x, radius, width - radius),
          y = clamp(body.position.y, radius, height - radius);
        // Project centres back inside the rounded upper corners as a final escape guard.
        const corner = Math.min(130, width / 2),
          cx = x < corner ? corner : x > width - corner ? width - corner : x;
        if (y < corner && cx !== x) {
          const dx = x - cx,
            dy = y - corner,
            dist = Math.hypot(dx, dy),
            limit = corner - radius;
          if (dist > limit) {
            x = cx + (dx / dist) * limit;
            y = corner + (dy / dist) * limit;
          }
        }
        if (x !== body.position.x || y !== body.position.y) {
          Body.setPosition(body, { x, y });
          Body.setVelocity(body, {
            x: body.velocity.x * 0.5,
            y: Math.abs(body.velocity.y) * 0.5,
          });
        }
        ball.style.transform = `translate3d(${x - radius}px,${y - radius}px,0)`;
      });
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (visible && !document.hidden && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    physics = {
      start,
      remove: (entry) => {
        if (entry.body) {
          Composite.remove(engine.world, entry.body);
          entry.body = null;
        }
      },
      stir: () =>
        balls.forEach(({ body }) => {
          Body.setVelocity(body, {
            x: (Math.random() - 0.5) * 12,
            y: -6 - Math.random() * 8,
          });
          Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.1);
        }),
    };
    new ResizeObserver(bounds).observe(field);
    document.addEventListener("visibilitychange", start);
    start();
  };
  new ResizeObserver(() => {
    if (!physics) layoutStatic();
  }).observe(field);
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        if (!reduced && !window.Matter && !field.dataset.loading) {
          field.dataset.loading = "true";
          const script = document.createElement("script");
          script.src =
            "https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js";
          script.onload = initPhysics;
          document.head.append(script);
        } else if (window.Matter) initPhysics();
        physics?.start();
      }
    },
    { rootMargin: "240px" },
  );
  observer.observe(field);
})();
