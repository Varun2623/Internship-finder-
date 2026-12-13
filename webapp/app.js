/**
 * ==========================================================================
 * Internship Finder Web Application - Main Controller & Reactive State Store
 * Managing Authentication, Internship Search/Filter, Application Workflow,
 * Student Profile, and Admin Management Dashboard
 * ==========================================================================
 */

// Initial Seed Data matching Android Repository
const SEED_INTERNSHIPS = [
  {
    id: 'int-101',
    title: 'Android Developer Intern',
    company: 'TechPulse Solutions',
    location: 'Bangalore, India (Remote)',
    stipend: '₹25,000 / month',
    duration: '3 Months',
    role: 'Development',
    description: 'Build native Kotlin & Jetpack Compose mobile features for modern Android apps. Integrate REST APIs and Firebase backend services.',
    eligibility: 'Computer Science / IT (2nd, 3rd, 4th Year)',
    isRemote: true,
    postedDate: Date.now() - 86400000 * 2
  },
  {
    id: 'int-102',
    title: 'Full Stack Web Engineering Intern',
    company: 'Nexus Digital Systems',
    location: 'Hyderabad, India',
    stipend: '₹30,000 / month',
    duration: '6 Months',
    role: 'Development',
    description: 'Develop responsive HTML5/CSS3 frontend web portals and Node.js REST API microservices. Collaborate with senior architects.',
    eligibility: 'B.Tech / B.E / MCA (3rd or 4th Year)',
    isRemote: false,
    postedDate: Date.now() - 86400000 * 4
  },
  {
    id: 'int-103',
    title: 'UI/UX Product Design Intern',
    company: 'DesignWorks Labs',
    location: 'Remote',
    stipend: '₹20,000 / month',
    duration: '3 Months',
    role: 'Design',
    description: 'Create high-fidelity wireframes, interactive Figma UI prototypes, and conduct user research for modern web & mobile interfaces.',
    eligibility: 'Open to all branches with design portfolio',
    isRemote: true,
    postedDate: Date.now() - 86400000 * 1
  },
  {
    id: 'int-104',
    title: 'AI & Data Science Research Intern',
    company: 'Cognitive AI Research',
    location: 'Bangalore, India',
    stipend: '₹35,000 / month',
    duration: '6 Months',
    role: 'Development',
    description: 'Train deep learning models for predictive telemetry analysis, NLP tasks, and computer vision dataset annotation.',
    eligibility: 'B.Tech / M.Tech in CS, AI, Data Science',
    isRemote: false,
    postedDate: Date.now() - 86400000 * 5
  },
  {
    id: 'int-105',
    title: 'Digital Marketing & Growth Intern',
    company: 'PulseBrand Media',
    location: 'Mumbai, India (Hybrid)',
    stipend: '₹18,000 / month',
    duration: '3 Months',
    role: 'Marketing',
    description: 'Manage growth campaigns, SEO optimization, social media analytics, and student community outreach.',
    eligibility: 'Any Degree / Branch (1st to 4th Year)',
    isRemote: true,
    postedDate: Date.now() - 86400000 * 3
  }
];

// Reactive Application State
const AppState = {
  currentUser: JSON.parse(localStorage.getItem('if_user')) || {
    name: 'Rajesh Kumar',
    email: 'rajesh.kumar@example.com',
    college: 'Indian Institute of Technology',
    branch: 'Computer Science & Engineering',
    yearOfStudy: '3rd Year',
    isAdmin: false
  },
  internships: JSON.parse(localStorage.getItem('if_internships')) || SEED_INTERNSHIPS,
  applications: JSON.parse(localStorage.getItem('if_applications')) || [
    {
      id: 'app-901',
      internshipId: 'int-101',
      internshipTitle: 'Android Developer Intern',
      company: 'TechPulse Solutions',
      applicantEmail: 'rajesh.kumar@example.com',
      applicantName: 'Rajesh Kumar',
      status: 'Reviewed', // 'Pending', 'Reviewed', 'Accepted', 'Rejected'
      timestamp: Date.now() - 86400000 * 1
    }
  ],
  savedIds: JSON.parse(localStorage.getItem('if_saved')) || ['int-102'],
  theme: localStorage.getItem('if_theme') || 'dark',
  activeScreen: 'screen-home'
};

// Initialize Web App
document.addEventListener('DOMContentLoaded', () => {
  setupTheme();
  setupNavigation();
  setupAuthHandlers();
  setupHomeDashboard();
  setupSearchEngine();
  setupApplicationsTracker();
  setupProfilePage();
  setupAdminDashboard();

  // Save seed data if first run
  persistData();
});

// Save to LocalStorage
function persistData() {
  localStorage.setItem('if_internships', JSON.stringify(AppState.internships));
  localStorage.setItem('if_applications', JSON.stringify(AppState.applications));
  localStorage.setItem('if_saved', JSON.stringify(AppState.savedIds));
  localStorage.setItem('if_user', JSON.stringify(AppState.currentUser));
}

// Theme Engine
function setupTheme() {
  document.documentElement.setAttribute('data-theme', AppState.theme);
  const themeToggle = document.getElementById('themeToggleBtn');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      AppState.theme = AppState.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', AppState.theme);
      localStorage.setItem('if_theme', AppState.theme);
      showToast(`Switched to ${AppState.theme} mode`);
    });
  }
}

// Client-Side Screen Router
function setupNavigation() {
  document.querySelectorAll('[data-screen]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const target = item.getAttribute('data-screen');

      // Admin access check
      if (target === 'screen-admin' && !AppState.currentUser.isAdmin) {
        showToast('Admin login required to access Admin Portal', 'warning');
        navigateToScreen('screen-auth');
        document.getElementById('authIdInput').value = 'admin@pulseguard.com';
        return;
      }

      navigateToScreen(target);
    });
  });
}

function navigateToScreen(screenId) {
  AppState.activeScreen = screenId;

  // Update navbar items
  document.querySelectorAll('.nav-item').forEach(el => {
    if (el.getAttribute('data-screen') === screenId) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  // Switch screens
  document.querySelectorAll('.screen').forEach(screen => {
    if (screen.id === screenId) {
      screen.classList.add('active');
    } else {
      screen.classList.remove('active');
    }
  });

  // Refresh active screen content
  if (screenId === 'screen-home') renderHomeContent();
  else if (screenId === 'screen-applications') renderApplicationsContent();
  else if (screenId === 'screen-profile') renderProfileContent();
  else if (screenId === 'screen-admin') renderAdminContent();
}

// Authentication Logic
function setupAuthHandlers() {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const tabLogin = document.getElementById('tabLoginBtn');
  const tabSignup = document.getElementById('tabSignupBtn');

  if (tabLogin && tabSignup) {
    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabSignup.classList.remove('active');
      document.getElementById('loginFormBox').style.display = 'block';
      document.getElementById('signupFormBox').style.display = 'none';
    });

    tabSignup.addEventListener('click', () => {
      tabSignup.classList.add('active');
      tabLogin.classList.remove('active');
      document.getElementById('signupFormBox').style.display = 'block';
      document.getElementById('loginFormBox').style.display = 'none';
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('authIdInput').value.trim();

      if (email === 'admin@pulseguard.com' || email === 'admin@internshipfinder.com') {
        AppState.currentUser = {
          name: 'Portal Administrator',
          email: email,
          college: 'Admin Command Center',
          branch: 'Operations',
          yearOfStudy: 'Admin',
          isAdmin: true
        };
        showToast('Logged in as Administrator');
        updateUserUI();
        navigateToScreen('screen-admin');
      } else {
        AppState.currentUser = {
          name: email.split('@')[0].replace('.', ' ').toUpperCase(),
          email: email,
          college: 'Indian Institute of Technology',
          branch: 'Computer Science',
          yearOfStudy: '3rd Year',
          isAdmin: false
        };
        showToast('Successfully logged in!');
        updateUserUI();
        navigateToScreen('screen-home');
      }
      persistData();
    });
  }

  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value;
      const email = document.getElementById('regEmail').value;
      const college = document.getElementById('regCollege').value;
      const branch = document.getElementById('regBranch').value;
      const year = document.getElementById('regYear').value;

      AppState.currentUser = {
        name, email, college, branch, yearOfStudy: year, isAdmin: false
      };

      showToast(`Account created for ${name}!`);
      updateUserUI();
      navigateToScreen('screen-home');
      persistData();
    });
  }

  // Demo Login Buttons
  const demoStudentBtn = document.getElementById('btnDemoStudent');
  if (demoStudentBtn) {
    demoStudentBtn.addEventListener('click', () => {
      AppState.currentUser = {
        name: 'Rajesh Kumar',
        email: 'rajesh.kumar@example.com',
        college: 'IIT Bombay',
        branch: 'Computer Science & Engineering',
        yearOfStudy: '3rd Year',
        isAdmin: false
      };
      showToast('Logged in as Demo Student (Rajesh Kumar)');
      updateUserUI();
      navigateToScreen('screen-home');
      persistData();
    });
  }

  const demoAdminBtn = document.getElementById('btnDemoAdmin');
  if (demoAdminBtn) {
    demoAdminBtn.addEventListener('click', () => {
      AppState.currentUser = {
        name: 'Portal Administrator',
        email: 'admin@pulseguard.com',
        college: 'System Operations',
        branch: 'Management',
        yearOfStudy: 'Admin',
        isAdmin: true
      };
      showToast('Logged in as Demo Administrator');
      updateUserUI();
      navigateToScreen('screen-admin');
      persistData();
    });
  }
}

function updateUserUI() {
  const nameEl = document.getElementById('navProfileName');
  const avatarEl = document.getElementById('navProfileAvatar');

  if (nameEl) nameEl.textContent = AppState.currentUser.name;
  if (avatarEl) avatarEl.textContent = AppState.currentUser.name.split(' ').map(n => n[0]).join('');
}

// Home Dashboard Renderer
function setupHomeDashboard() {
  renderHomeContent();
}

function renderHomeContent() {
  const greetingEl = document.getElementById('homeUserGreeting');
  if (greetingEl) {
    greetingEl.textContent = `Welcome back, ${AppState.currentUser.name}! 👋`;
  }

  // Recommended Internships Carousel
  const recContainer = document.getElementById('recommendedList');
  if (recContainer) {
    recContainer.innerHTML = '';
    AppState.internships.slice(0, 3).forEach(internship => {
      recContainer.appendChild(createRecommendedCard(internship));
    });
  }

  // Trending Internships Grid
  const trendContainer = document.getElementById('trendingList');
  if (trendContainer) {
    trendContainer.innerHTML = '';
    AppState.internships.forEach(internship => {
      trendContainer.appendChild(createInternshipCard(internship));
    });
  }
}

function createRecommendedCard(internship) {
  const card = document.createElement('div');
  card.className = 'card';
  card.style.cssText = 'min-width: 290px; flex: 1; cursor: pointer;';
  card.onclick = () => openDetailModal(internship);

  card.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
      <div class="company-logo">${internship.company[0]}</div>
      <div>
        <div style="font-weight: 700; font-size: 1.05rem;">${internship.title}</div>
        <div style="font-size: 0.85rem; color: var(--primary-sky); font-weight: 600;">${internship.company}</div>
      </div>
    </div>
    <div style="font-size: 0.85rem; color: var(--text-secondary); display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px;">
      <div>💰 Stipend: <strong style="color: var(--text-primary);">${internship.stipend}</strong></div>
      <div>📍 Location: ${internship.location}</div>
    </div>
    <button class="btn btn-primary btn-sm" style="width: 100%;">View & Apply</button>
  `;
  return card;
}

function createInternshipCard(internship) {
  const card = document.createElement('div');
  card.className = 'internship-card';

  const isApplied = AppState.applications.some(a => a.internshipId === internship.id && a.applicantEmail === AppState.currentUser.email);

  card.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start;">
      <div style="display: flex; gap: 16px;">
        <div class="company-logo">${internship.company[0]}</div>
        <div>
          <h3 style="font-size: 1.15rem; font-weight: 700;">${internship.title}</h3>
          <div style="color: var(--primary-sky); font-weight: 600; font-size: 0.9rem; margin-top: 2px;">${internship.company}</div>
        </div>
      </div>
      <span class="chip" style="background: rgba(59, 130, 246, 0.15); color: var(--primary-sky); font-weight: 700;">
        ${internship.isRemote ? 'REMOTE' : 'ONSITE'}
      </span>
    </div>

    <p style="font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
      ${internship.description}
    </p>

    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding-top: 10px; border-top: 1px solid var(--border-color);">
      <div style="font-size: 0.88rem; color: var(--text-secondary);">
        💰 <strong style="color: var(--text-primary);">${internship.stipend}</strong> • ⏱️ ${internship.duration}
      </div>
      <div style="display: flex; gap: 10px;">
        <button class="btn btn-secondary btn-sm" onclick="openDetailModalById('${internship.id}')">Details</button>
        ${isApplied ? 
          `<button class="btn btn-secondary btn-sm" disabled style="color: var(--status-accepted); font-weight: 700;">Applied ✓</button>` :
          `<button class="btn btn-primary btn-sm" onclick="applyForInternship('${internship.id}')">Apply Now</button>`
        }
      </div>
    </div>
  `;
  return card;
}

// Search & Filter Engine
function setupSearchEngine() {
  const searchInput = document.getElementById('searchQueryInput');
  const chipContainer = document.getElementById('filterChipsContainer');

  let activeFilter = '';

  if (chipContainer) {
    chipContainer.addEventListener('click', (e) => {
      if (e.target.classList.contains('chip')) {
        chipContainer.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        const val = e.target.getAttribute('data-filter');

        if (activeFilter === val) {
          activeFilter = '';
        } else {
          activeFilter = val;
          e.target.classList.add('active');
        }
        renderSearchResults(searchInput ? searchInput.value : '', activeFilter);
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderSearchResults(e.target.value, activeFilter);
    });
  }

  // Initial render
  renderSearchResults('', '');
}

function renderSearchResults(query, filter) {
  const resultsContainer = document.getElementById('searchResultsList');
  if (!resultsContainer) return;

  const q = query.toLowerCase();

  const filtered = AppState.internships.filter(item => {
    const matchesQuery = item.title.toLowerCase().includes(q) ||
                         item.company.toLowerCase().includes(q) ||
                         item.description.toLowerCase().includes(q) ||
                         item.role.toLowerCase().includes(q);

    const matchesFilter = !filter || 
                          (filter === 'Remote' && item.isRemote) ||
                          (filter === 'Onsite' && !item.isRemote) ||
                          (item.role.toLowerCase() === filter.toLowerCase());

    return matchesQuery && matchesFilter;
  });

  resultsContainer.innerHTML = '';
  if (filtered.length === 0) {
    resultsContainer.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--text-muted);">
        No internships found matching your search criteria. Try a different keyword or filter.
      </div>
    `;
    return;
  }

  filtered.forEach(internship => {
    resultsContainer.appendChild(createInternshipCard(internship));
  });
}

// Modal Details Window
function openDetailModalById(id) {
  const item = AppState.internships.find(i => i.id === id);
  if (item) openDetailModal(item);
}

function openDetailModal(internship) {
  const modal = document.getElementById('detailModal');
  const body = document.getElementById('detailModalBody');

  if (!modal || !body) return;

  const isApplied = AppState.applications.some(a => a.internshipId === internship.id && a.applicantEmail === AppState.currentUser.email);

  body.innerHTML = `
    <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 20px;">
      <div class="company-logo" style="width: 56px; height: 56px; font-size: 1.5rem;">${internship.company[0]}</div>
      <div>
        <h2 style="font-size: 1.4rem; font-weight: 700;">${internship.title}</h2>
        <div style="color: var(--primary-sky); font-weight: 600; font-size: 1rem;">${internship.company}</div>
      </div>
    </div>

    <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px;">
      <span class="chip">📍 ${internship.location}</span>
      <span class="chip">💰 ${internship.stipend}</span>
      <span class="chip">⏱️ ${internship.duration}</span>
      <span class="chip">🏷️ ${internship.role}</span>
    </div>

    <h4 style="font-size: 1rem; font-weight: 700; margin-bottom: 8px;">Role Description</h4>
    <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 20px;">
      ${internship.description}
    </p>

    <h4 style="font-size: 1rem; font-weight: 700; margin-bottom: 8px;">Eligibility Criteria</h4>
    <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 24px;">
      ${internship.eligibility}
    </p>

    <div style="display: flex; justify-content: flex-end; gap: 12px;">
      <button class="btn btn-secondary" onclick="document.getElementById('detailModal').classList.remove('active')">Close</button>
      ${isApplied ?
        `<button class="btn btn-secondary" disabled style="color: var(--status-accepted); font-weight: 700;">Already Applied ✓</button>` :
        `<button class="btn btn-primary" onclick="applyForInternship('${internship.id}'); document.getElementById('detailModal').classList.remove('active');">Submit Application</button>`
      }
    </div>
  `;

  modal.classList.add('active');

  const closeBtn = document.getElementById('closeDetailModal');
  if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');
}

// Application Submission Workflow
function applyForInternship(internshipId) {
  const internship = AppState.internships.find(i => i.id === internshipId);
  if (!internship) return;

  const alreadyApplied = AppState.applications.some(a => a.internshipId === internshipId && a.applicantEmail === AppState.currentUser.email);
  if (alreadyApplied) {
    showToast('You have already applied for this internship!', 'warning');
    return;
  }

  const newApp = {
    id: `app-${Date.now()}`,
    internshipId: internship.id,
    internshipTitle: internship.title,
    company: internship.company,
    applicantEmail: AppState.currentUser.email,
    applicantName: AppState.currentUser.name,
    status: 'Pending',
    timestamp: Date.now()
  };

  AppState.applications.unshift(newApp);
  persistData();

  showToast(`Successfully applied for ${internship.title} at ${internship.company}! 🎉`);

  // Refresh current screen views
  renderHomeContent();
  renderSearchResults(document.getElementById('searchQueryInput')?.value || '', '');
  renderApplicationsContent();
}

// Applications Tracker Page
function setupApplicationsTracker() {
  renderApplicationsContent();
}

function renderApplicationsContent() {
  const container = document.getElementById('applicationsList');
  if (!container) return;

  const userApps = AppState.applications.filter(a => a.applicantEmail === AppState.currentUser.email);

  container.innerHTML = '';
  if (userApps.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 40px;">
        <h3 style="font-size: 1.1rem; margin-bottom: 8px;">No Applications Yet</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 20px;">Explore trending internships and submit your first application!</p>
        <button class="btn btn-primary btn-sm" data-screen="screen-search">Explore Internships</button>
      </div>
    `;
    return;
  }

  userApps.forEach(app => {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.marginBottom = '16px';

    let statusClass = 'status-pending';
    if (app.status === 'Reviewed') statusClass = 'status-reviewed';
    else if (app.status === 'Accepted') statusClass = 'status-accepted';
    else if (app.status === 'Rejected') statusClass = 'status-rejected';

    card.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
        <div>
          <h3 style="font-size: 1.15rem; font-weight: 700;">${app.internshipTitle}</h3>
          <div style="color: var(--primary-sky); font-weight: 600; font-size: 0.9rem;">${app.company}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
            Applied on: ${new Date(app.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
        <div>
          <span class="status-pill ${statusClass}">${app.status}</span>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// Student Profile Renderer
function setupProfilePage() {
  renderProfileContent();
}

function renderProfileContent() {
  const nameEl = document.getElementById('profName');
  const emailEl = document.getElementById('profEmail');
  const collegeEl = document.getElementById('profCollege');
  const branchEl = document.getElementById('profBranch');
  const yearEl = document.getElementById('profYear');

  if (nameEl) nameEl.textContent = AppState.currentUser.name;
  if (emailEl) emailEl.textContent = AppState.currentUser.email;
  if (collegeEl) collegeEl.textContent = AppState.currentUser.college;
  if (branchEl) branchEl.textContent = AppState.currentUser.branch;
  if (yearEl) yearEl.textContent = AppState.currentUser.yearOfStudy;

  const countEl = document.getElementById('appliedCountBadge');
  const userApps = AppState.applications.filter(a => a.applicantEmail === AppState.currentUser.email);
  if (countEl) countEl.textContent = userApps.length;
}

// Admin Management Dashboard
function setupAdminDashboard() {
  const form = document.getElementById('newInternshipForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('postTitle').value;
      const company = document.getElementById('postCompany').value;
      const location = document.getElementById('postLocation').value;
      const stipend = document.getElementById('postStipend').value;
      const duration = document.getElementById('postDuration').value;
      const role = document.getElementById('postRole').value;
      const isRemote = document.getElementById('postRemote').checked;
      const description = document.getElementById('postDescription').value;
      const eligibility = document.getElementById('postEligibility').value;

      const newPost = {
        id: `int-${Date.now()}`,
        title, company, location, stipend, duration, role, isRemote, description, eligibility,
        postedDate: Date.now()
      };

      AppState.internships.unshift(newPost);
      persistData();

      showToast(`Published new internship: ${title}!`);
      form.reset();
      document.getElementById('postModal').classList.remove('active');

      renderAdminContent();
      renderHomeContent();
    });
  }

  renderAdminContent();
}

function renderAdminContent() {
  const container = document.getElementById('adminApplicationsTableBody');
  if (!container) return;

  container.innerHTML = '';
  if (AppState.applications.length === 0) {
    container.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 20px; color: var(--text-muted);">No student applications submitted yet.</td></tr>`;
    return;
  }

  AppState.applications.forEach(app => {
    const tr = document.createElement('tr');
    tr.style.borderBottom = '1px solid var(--border-color)';

    tr.innerHTML = `
      <td style="padding: 12px 16px;">
        <div style="font-weight: 600;">${app.applicantName}</div>
        <div style="font-size: 0.8rem; color: var(--text-muted);">${app.applicantEmail}</div>
      </td>
      <td style="padding: 12px 16px;">
        <div style="font-weight: 600;">${app.internshipTitle}</div>
        <div style="font-size: 0.8rem; color: var(--primary-sky);">${app.company}</div>
      </td>
      <td style="padding: 12px 16px; font-size: 0.85rem; color: var(--text-secondary);">
        ${new Date(app.timestamp).toLocaleDateString()}
      </td>
      <td style="padding: 12px 16px;">
        <span class="status-pill status-${app.status.toLowerCase()}">${app.status}</span>
      </td>
      <td style="padding: 12px 16px;">
        <div style="display: flex; gap: 6px;">
          <button class="btn btn-secondary btn-sm" onclick="updateAppStatus('${app.id}', 'Accepted')" style="color: var(--status-accepted);">Accept</button>
          <button class="btn btn-secondary btn-sm" onclick="updateAppStatus('${app.id}', 'Rejected')" style="color: var(--status-rejected);">Reject</button>
        </div>
      </td>
    `;
    container.appendChild(tr);
  });
}

function updateAppStatus(appId, newStatus) {
  const app = AppState.applications.find(a => a.id === appId);
  if (app) {
    app.status = newStatus;
    persistData();
    showToast(`Updated application status for ${app.applicantName} to ${newStatus}`);
    renderAdminContent();
  }
}

// Global Toast System
function showToast(message, type = 'info') {
  let toastContainer = document.getElementById('toastContainer');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toastContainer';
    toastContainer.style.cssText = 'position: fixed; bottom: 28px; right: 28px; z-index: 2000; display: flex; flex-direction: column; gap: 10px;';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  toast.style.cssText = `
    background: #1e293b;
    color: #f8fafc;
    border: 1px solid rgba(59, 130, 246, 0.4);
    border-left: 4px solid #3b82f6;
    padding: 14px 22px;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 600;
    box-shadow: 0 10px 30px rgba(0,0,0,0.35);
    backdrop-filter: blur(12px);
    animation: fadeIn 0.3s ease-in-out;
  `;
  toast.textContent = message;

  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}
