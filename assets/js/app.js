import { auth, db, storage } from "./firebase-app.js";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  doc,
  getDoc,
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";

const roleRoutes = {
  CEO: "dashboard.html",
  SUPPORT: "support.html",
  FINANCE: "finance.html"
};

const page = document.body.dataset.page;
const requiredRoles = (document.body.dataset.requiredRoles || "")
  .split(",")
  .map((role) => role.trim())
  .filter(Boolean);
const isPublic = document.body.dataset.public === "true";

const setUserBadge = (profile) => {
  const nameNode = document.querySelector("[data-user-name]");
  const roleNode = document.querySelector("[data-user-role]");
  if (nameNode) nameNode.textContent = profile.name || profile.email;
  if (roleNode) roleNode.textContent = profile.role || "-";
};

const fetchUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
};

const routeByRole = (role) => {
  const target = roleRoutes[role] || "unauthorized.html";
  if (!window.location.href.includes(target)) {
    window.location.href = target;
  }
};

const handleAuthState = () => {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      if (!isPublic) window.location.href = "login.html";
      return;
    }

    const profile = await fetchUserProfile(user.uid);
    if (!profile) {
      window.location.href = "unauthorized.html";
      return;
    }

    window.auraUser = { uid: user.uid, ...profile };
    setUserBadge(profile);

    if (requiredRoles.length && !requiredRoles.includes(profile.role) && profile.role !== "CEO") {
      window.location.href = "unauthorized.html";
      return;
    }

    if (page === "login") {
      routeByRole(profile.role);
    }
  });
};

const initLogin = () => {
  const form = document.querySelector("[data-login-form]");
  const error = document.querySelector("[data-login-error]");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (error) error.textContent = "";

    const email = form.querySelector("[name=email]").value.trim();
    const password = form.querySelector("[name=password]").value.trim();

    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const profile = await fetchUserProfile(credential.user.uid);
      if (!profile) {
        window.location.href = "unauthorized.html";
        return;
      }
      routeByRole(profile.role);
    } catch (err) {
      if (error) error.textContent = "تعذر تسجيل الدخول. تحقق من البيانات.";
    }
  });
};

const initLogout = () => {
  const logoutBtn = document.querySelector("[data-logout]");
  if (!logoutBtn) return;
  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "login.html";
  });
};

const uploadFile = async (file, path) => {
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
};

const recordMedia = async (payload) => {
  await addDoc(collection(db, "media"), {
    ...payload,
    createdAt: serverTimestamp()
  });
};

const initSupportModal = () => {
  const trigger = document.querySelector("[data-support-trigger]");
  const modal = document.querySelector("[data-support-modal]");
  const closeBtn = document.querySelector("[data-support-close]");
  const form = document.querySelector("[data-support-form]");
  const toast = document.querySelector("[data-toast]");

  if (trigger && modal) {
    trigger.addEventListener("click", () => modal.classList.add("active"));
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => modal.classList.remove("active"));
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const title = form.querySelector("[name=title]").value.trim();
      const description = form.querySelector("[name=description]").value.trim();
      const category = form.querySelector("[name=category]").value;
      const file = form.querySelector("[name=attachment]").files[0];

      const ticketRef = await addDoc(collection(db, "tickets"), {
        title,
        description,
        category,
        status: "جديدة",
        progress: 15,
        createdAt: serverTimestamp(),
        createdBy: window.auraUser?.uid || null,
        createdByName: window.auraUser?.name || null
      });

      if (file) {
        const url = await uploadFile(file, `tickets/${ticketRef.id}/${file.name}`);
        await updateDoc(ticketRef, {
          attachmentUrl: url,
          attachmentName: file.name
        });
      }

      form.reset();
      if (modal) modal.classList.remove("active");
      if (toast) {
        toast.textContent = "تم إرسال الطلب بنجاح.";
        toast.classList.add("active");
        setTimeout(() => toast.classList.remove("active"), 2400);
      }
    });
  }
};

const initSupportTicketsPage = () => {
  const tableBody = document.querySelector("[data-tickets-body]");
  if (!tableBody) return;

  const ticketsQuery = query(collection(db, "tickets"), orderBy("createdAt", "desc"));
  onSnapshot(ticketsQuery, (snapshot) => {
    tableBody.innerHTML = "";
    snapshot.forEach((docSnap) => {
      const ticket = docSnap.data();
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><span class="badge ${ticket.status === "جديدة" ? "alert" : "normal"}">${ticket.status || "-"}</span></td>
        <td>${ticket.title || "-"}</td>
        <td>${ticket.category || "-"}</td>
        <td>${ticket.createdByName || "-"}</td>
        <td>${ticket.progress || 0}%</td>
        <td>
          <div class="progress">
            <span style="width:${ticket.progress || 0}%"></span>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });
  });
};

const initCMS = () => {
  const list = document.querySelector("[data-pages-list]");
  const form = document.querySelector("[data-page-form]");
  const newPageBtn = document.querySelector("[data-new-page]");
  if (!list || !form) return;

  const titleInput = form.querySelector("[name=title]");
  const slugInput = form.querySelector("[name=slug]");
  const statusInput = form.querySelector("[name=status]");
  const sectionType = form.querySelector("[name=section-type]");
  const sectionTitle = form.querySelector("[name=section-title]");
  const sectionContent = form.querySelector("[name=section-content]");
  const sectionFile = form.querySelector("[name=section-file]");
  const addSectionBtn = form.querySelector("[data-add-section]");
  const sectionsList = form.querySelector("[data-sections-list]");

  let currentPageId = null;
  let currentSections = [];

  const renderSections = () => {
    sectionsList.innerHTML = "";
    currentSections.forEach((section, index) => {
      const item = document.createElement("div");
      item.className = "glass card";
      item.innerHTML = `
        <div class="status-row">
          <div>
            <strong>${section.title || "قسم بدون عنوان"}</strong>
            <p class="section-subtitle">${section.type}</p>
          </div>
          <div class="hero-actions">
            <button class="btn secondary" data-move-up>⬆</button>
            <button class="btn secondary" data-move-down>⬇</button>
            <button class="btn alert" data-delete>حذف</button>
          </div>
        </div>
        <p class="section-subtitle">${section.content || ""}</p>
        ${section.mediaUrl ? `<a class="btn secondary" href="${section.mediaUrl}" target="_blank">عرض الملف</a>` : ""}
      `;
      item.querySelector("[data-delete]").addEventListener("click", () => {
        currentSections.splice(index, 1);
        renderSections();
      });
      item.querySelector("[data-move-up]").addEventListener("click", () => {
        if (index === 0) return;
        [currentSections[index - 1], currentSections[index]] = [currentSections[index], currentSections[index - 1]];
        renderSections();
      });
      item.querySelector("[data-move-down]").addEventListener("click", () => {
        if (index === currentSections.length - 1) return;
        [currentSections[index + 1], currentSections[index]] = [currentSections[index], currentSections[index + 1]];
        renderSections();
      });
      sectionsList.appendChild(item);
    });
  };

  const renderPagesList = (pages) => {
    list.innerHTML = "";
    pages.forEach((pageItem) => {
      const button = document.createElement("button");
      button.className = "btn secondary";
      button.textContent = pageItem.title || pageItem.slug;
      button.addEventListener("click", () => {
        currentPageId = pageItem.id;
        titleInput.value = pageItem.title || "";
        slugInput.value = pageItem.slug || "";
        statusInput.value = pageItem.status || "draft";
        currentSections = pageItem.sections || [];
        renderSections();
      });
      list.appendChild(button);
    });
  };

  onSnapshot(query(collection(db, "pages"), orderBy("updatedAt", "desc")), (snapshot) => {
    const pages = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
    renderPagesList(pages);
  });

  if (newPageBtn) {
    newPageBtn.addEventListener("click", () => {
    currentPageId = null;
    titleInput.value = "";
    slugInput.value = "";
    statusInput.value = "draft";
    currentSections = [];
    renderSections();
    });
  }

  addSectionBtn.addEventListener("click", async () => {
    const newSection = {
      type: sectionType.value,
      title: sectionTitle.value.trim(),
      content: sectionContent.value.trim(),
      mediaUrl: ""
    };

    if (sectionFile.files[0]) {
      const file = sectionFile.files[0];
      const uploadPath = `media/${currentPageId || "drafts"}/${Date.now()}-${file.name}`;
      newSection.mediaUrl = await uploadFile(file, uploadPath);
      await recordMedia({
        pageId: currentPageId || "draft",
        name: file.name,
        type: file.type,
        url: newSection.mediaUrl
      });
    }

    currentSections.push(newSection);
    sectionTitle.value = "";
    sectionContent.value = "";
    sectionFile.value = "";
    renderSections();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = {
      title: titleInput.value.trim(),
      slug: slugInput.value.trim(),
      status: statusInput.value,
      sections: currentSections,
      updatedAt: serverTimestamp()
    };

    if (currentPageId) {
      await updateDoc(doc(db, "pages", currentPageId), payload);
    } else {
      await addDoc(collection(db, "pages"), { ...payload, createdAt: serverTimestamp() });
    }
  });
};

const initFinance = () => {
  const financeTable = document.querySelector("[data-finance-body]");
  if (!financeTable) return;
  onSnapshot(query(collection(db, "finance"), orderBy("createdAt", "desc")), (snapshot) => {
    financeTable.innerHTML = "";
    snapshot.forEach((docSnap) => {
      const row = document.createElement("tr");
      const item = docSnap.data();
      row.innerHTML = `
        <td>${item.title || "-"}</td>
        <td>${item.amount || "-"}</td>
        <td>${item.status || "-"}</td>
        <td>${item.date || "-"}</td>
      `;
      financeTable.appendChild(row);
    });
  });
};

handleAuthState();
initLogin();
initLogout();
initSupportModal();

if (page === "content") initCMS();
if (page === "support") initSupportTicketsPage();
if (page === "finance") initFinance();

