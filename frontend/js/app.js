// ==========================================================================
// ASCEND FRONTEND SPA CONTROLLER & APPLICATION STATE
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // 1. APPLICATION STATE
    // ----------------------------------------------------
    const state = {
        currentUser: null,
        projects: [],
        activeProject: null,
        activeProjectMembers: [],
        activeProjectTasks: [],
        activeTab: 'dashboard' // 'dashboard' | 'kanban' | 'team'
    };

    // ----------------------------------------------------
    // 2. DOM CACHE SELECTORS
    // ----------------------------------------------------
    const dom = {
        // Sections
        authSection: document.getElementById('auth-section'),
        dashboardSection: document.getElementById('dashboard-section'),
        
        // Auth Cards & Forms
        loginCard: document.getElementById('login-card'),
        signupCard: document.getElementById('signup-card'),
        loginForm: document.getElementById('login-form'),
        signupForm: document.getElementById('signup-form'),
        showSignup: document.getElementById('show-signup'),
        showLogin: document.getElementById('show-login'),
        btnLogout: document.getElementById('btn-logout'),

        // Sidebar
        projectList: document.getElementById('project-list'),
        btnCreateProjectTrigger: document.getElementById('btn-create-project-trigger'),
        btnCreateProjectZero: document.getElementById('btn-create-project-zero'),
        userNameLbl: document.getElementById('user-name-lbl'),
        userEmailLbl: document.getElementById('user-email-lbl'),
        userAvatarLbl: document.getElementById('user-avatar-lbl'),

        // Main Work Area Panes
        projectZeroState: document.getElementById('project-zero-state'),
        projectActiveContainer: document.getElementById('project-active-container'),
        
        // Active Project Info
        activeProjectTitle: document.getElementById('active-project-title'),
        activeProjectDesc: document.getElementById('active-project-desc'),
        roleBadge: document.getElementById('role-badge'),
        
        // Nav Tabs
        navTabs: document.querySelectorAll('.nav-tab'),
        tabPanes: document.querySelectorAll('.tab-pane'),
        
        // Tab Actions
        btnCreateTaskTrigger: document.getElementById('btn-create-task-trigger'),
        btnInviteMemberTrigger: document.getElementById('btn-invite-member-trigger'),

        // Metrics Stats
        statTotal: document.getElementById('stat-total'),
        statProgress: document.getElementById('stat-progress'),
        statCompleted: document.getElementById('stat-completed'),
        statOverdue: document.getElementById('stat-overdue'),
        
        // Donut Chart Progress
        donutProgress: document.getElementById('donut-progress'),
        chartPercentageText: document.getElementById('chart-percentage-text'),
        legendTodoCount: document.getElementById('legend-todo-count'),
        legendProgressCount: document.getElementById('legend-progress-count'),
        legendCompletedCount: document.getElementById('legend-completed-count'),
        
        // Dashboard Urgent Tasks
        urgentTasksContainer: document.getElementById('urgent-tasks-container'),

        // Kanban columns lists
        listTodoCards: document.getElementById('list-todo-cards'),
        listProgressCards: document.getElementById('list-progress-cards'),
        listDoneCards: document.getElementById('list-done-cards'),
        countTodo: document.getElementById('count-todo'),
        countProgress: document.getElementById('count-progress'),
        countCompleted: document.getElementById('count-completed'),

        // Team Table
        teamMembersList: document.getElementById('team-members-list'),

        // Modals
        modalCreateProject: document.getElementById('modal-create-project'),
        modalCreateTask: document.getElementById('modal-create-task'),
        modalEditTask: document.getElementById('modal-edit-task'),
        modalInviteMember: document.getElementById('modal-invite-member'),
        
        // Close modal buttons
        btnCloseModals: document.querySelectorAll('.btn-close-modal'),

        // Forms inside Modals
        createProjectForm: document.getElementById('create-project-form'),
        createTaskForm: document.getElementById('create-task-form'),
        editTaskForm: document.getElementById('edit-task-form'),
        inviteMemberForm: document.getElementById('invite-member-form'),
        
        // Edit Task modal specific elements
        editTaskId: document.getElementById('edit-task-id'),
        editTaskTitle: document.getElementById('edit-task-title'),
        editTaskDesc: document.getElementById('edit-task-desc'),
        editTaskPriority: document.getElementById('edit-task-priority'),
        editTaskStatus: document.getElementById('edit-task-status'),
        editTaskAssignee: document.getElementById('edit-task-assignee'),
        editTaskDue: document.getElementById('edit-task-due'),
        btnDeleteTask: document.getElementById('btn-delete-task')
    };

    // ----------------------------------------------------
    // 3. TOAST NOTIFICATION UTILITY
    // ----------------------------------------------------
    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconName = 'info';
        if (type === 'success') iconName = 'check-circle-2';
        if (type === 'error') iconName = 'alert-octagon';
        
        toast.innerHTML = `<i data-lucide="${iconName}"></i> <span>${message}</span>`;
        container.appendChild(toast);
        
        lucide.createIcons({ attrs: { class: 'toast-icon' } });

        // Auto remove toast
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 4000);
    }

    // ----------------------------------------------------
    // 4. AUTHENTICATION & UI FLOWS
    // ----------------------------------------------------
    function initAuth() {
        if (window.api.isAuthenticated()) {
            loadUserProfile();
        } else {
            showAuthView();
        }
    }

    function showAuthView() {
        dom.authSection.classList.remove('hidden');
        dom.dashboardSection.classList.add('hidden');
    }

    function showDashboardView() {
        dom.authSection.classList.add('hidden');
        dom.dashboardSection.classList.remove('hidden');
        loadProjects();
    }

    async function loadUserProfile() {
        try {
            const user = await window.api.getCurrentUser();
            state.currentUser = user;
            
            // Render profile widget info
            dom.userNameLbl.textContent = user.username;
            dom.userEmailLbl.textContent = user.email;
            dom.userAvatarLbl.textContent = user.username.substring(0, 2).toUpperCase();
            
            showDashboardView();
        } catch (error) {
            showToast('Failed to fetch user profile', 'error');
            window.api.clearToken();
            showAuthView();
        }
    }

    // ----------------------------------------------------
    // 5. PROJECT LOGIC
    // ----------------------------------------------------
    async function loadProjects() {
        try {
            const projects = await window.api.getProjects();
            state.projects = projects;
            renderProjectsList();
            
            // If we have projects and no active project, don't automatically select one
            // We'll show the zero state until they click one.
            if (state.activeProject) {
                // If there's an active project, refresh its details
                const stillExists = projects.find(p => p.id === state.activeProject.id);
                if (stillExists) {
                    selectProject(state.activeProject.id);
                } else {
                    state.activeProject = null;
                    showZeroState();
                }
            } else {
                showZeroState();
            }
        } catch (error) {
            showToast('Could not load projects', 'error');
        }
    }

    function renderProjectsList() {
        dom.projectList.innerHTML = '';
        state.projects.forEach(project => {
            const li = document.createElement('li');
            const isActive = state.activeProject && state.activeProject.id === project.id;
            li.className = `project-item ${isActive ? 'active' : ''}`;
            li.innerHTML = `<i data-lucide="folder"></i> <span>${escapeHTML(project.name)}</span>`;
            li.addEventListener('click', () => selectProject(project.id));
            dom.projectList.appendChild(li);
        });
        lucide.createIcons();
    }

    function showZeroState() {
        dom.projectZeroState.classList.remove('hidden');
        dom.projectActiveContainer.classList.add('hidden');
    }

    async function selectProject(projectId) {
        try {
            const projectDetails = await window.api.getProjectDetails(projectId);
            state.activeProject = projectDetails;
            state.activeProjectMembers = projectDetails.members;
            
            // Fetch tasks for the project
            const tasks = await window.api.getTasks(projectId);
            state.activeProjectTasks = tasks;
            
            // Render active project
            dom.projectZeroState.classList.add('hidden');
            dom.projectActiveContainer.classList.remove('hidden');
            
            dom.activeProjectTitle.textContent = projectDetails.name;
            dom.activeProjectDesc.textContent = projectDetails.description || 'No description provided';
            
            // Enforce RBAC roles inside client UI
            const userMembership = projectDetails.members.find(m => m.user_id === state.currentUser.id) || 
                                   (projectDetails.owner_id === state.currentUser.id ? { role: 'Admin' } : null);
            const userRole = userMembership ? userMembership.role : 'Member';
            
            dom.roleBadge.textContent = userRole;
            dom.roleBadge.className = `role-badge ${userRole === 'Admin' ? 'badge-admin' : 'badge-member'}`;
            
            // If they are a project Admin, they can add tasks and invite members
            if (userRole === 'Admin') {
                dom.btnCreateTaskTrigger.classList.remove('hidden');
                dom.btnInviteMemberTrigger.classList.remove('hidden');
            } else {
                dom.btnCreateTaskTrigger.classList.add('hidden');
                dom.btnInviteMemberTrigger.classList.add('hidden');
            }

            // Sync project list active class
            renderProjectsList();

            // Populate form drop downs with project members
            populateAssigneeDropdowns();

            // Render current active tab pane
            renderActiveTab();
            
        } catch (error) {
            showToast('Could not load project workspace details', 'error');
            console.error(error);
        }
    }

    function populateAssigneeDropdowns() {
        const selects = [
            document.getElementById('task-assignee'),
            document.getElementById('edit-task-assignee')
        ];
        
        selects.forEach(select => {
            if (!select) return;
            select.innerHTML = '<option value="">Unassigned</option>';
            state.activeProjectMembers.forEach(member => {
                const opt = document.createElement('option');
                opt.value = member.user_id;
                opt.textContent = `${member.username} (${member.email})`;
                select.appendChild(opt);
            });
        });
    }

    // ----------------------------------------------------
    // 6. DASHBOARD STATISTICS & RENDER
    // ----------------------------------------------------
    function renderActiveTab() {
        dom.tabPanes.forEach(pane => {
            pane.classList.remove('active');
        });
        
        const activePane = document.getElementById(`tab-${state.activeTab}`);
        if (activePane) {
            activePane.classList.add('active');
        }

        if (state.activeTab === 'dashboard') {
            renderDashboardTab();
        } else if (state.activeTab === 'kanban') {
            renderKanbanTab();
        } else if (state.activeTab === 'team') {
            renderTeamTab();
        }
    }

    function renderDashboardTab() {
        const tasks = state.activeProjectTasks;
        const total = tasks.length;
        const todo = tasks.filter(t => t.status === 'Todo').length;
        const inProgress = tasks.filter(t => t.status === 'In Progress').length;
        const completed = tasks.filter(t => t.status === 'Done').length;
        
        // Calculate overdue tasks (Status != Done and dueDate < today)
        const today = new Date().setHours(0,0,0,0);
        const overdue = tasks.filter(t => {
            if (t.status === 'Done' || !t.due_date) return false;
            return new Date(t.due_date).getTime() < today;
        }).length;

        // Animate metrics counter values
        animateCounter(dom.statTotal, total);
        animateCounter(dom.statProgress, inProgress);
        animateCounter(dom.statCompleted, completed);
        animateCounter(dom.statOverdue, overdue);

        // Circular progress chart
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
        dom.chartPercentageText.textContent = `${completionRate}%`;
        
        // Donut SVG circumference is 502 (2 * pi * r => 2 * 3.1415 * 80 = ~502)
        const offset = 502 - (502 * completionRate) / 100;
        dom.donutProgress.style.strokeDashoffset = offset;

        dom.legendTodoCount.textContent = `Todo: ${todo}`;
        dom.legendProgressCount.textContent = `In Progress: ${inProgress}`;
        dom.legendCompletedCount.textContent = `Completed: ${completed}`;

        // Urgent attention tasks list
        renderUrgentTasksList();
    }

    function animateCounter(element, targetValue) {
        let current = parseInt(element.textContent) || 0;
        const duration = 800; // ms
        const stepTime = Math.abs(Math.floor(duration / (targetValue - current || 1)));
        const increment = targetValue > current ? 1 : -1;
        
        if (current === targetValue) {
            element.textContent = targetValue;
            return;
        }

        const timer = setInterval(() => {
            current += increment;
            element.textContent = current;
            if (current === targetValue) {
                clearInterval(timer);
            }
        }, Math.max(stepTime, 15));
    }

    function renderUrgentTasksList() {
        dom.urgentTasksContainer.innerHTML = '';
        
        // Filter urgent tasks: High Priority first, or Overdue, sorted by due date
        const urgent = [...state.activeProjectTasks]
            .filter(t => t.status !== 'Done')
            .sort((a, b) => {
                if (a.priority === 'High' && b.priority !== 'High') return -1;
                if (b.priority === 'High' && a.priority !== 'High') return 1;
                if (!a.due_date) return 1;
                if (!b.due_date) return -1;
                return new Date(a.due_date) - new Date(b.due_date);
            })
            .slice(0, 4);

        if (urgent.length === 0) {
            dom.urgentTasksContainer.innerHTML = `
                <div class="subtext text-center py-4" style="padding: 24px 0; text-align: center;">
                    <i data-lucide="check-square" style="width: 24px; height: 24px; color: var(--color-success); margin-bottom: 8px;"></i>
                    <p>All caught up! No urgent pending tasks found.</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        urgent.forEach(task => {
            const isOverdue = task.due_date && new Date(task.due_date).getTime() < new Date().setHours(0,0,0,0);
            
            const item = document.createElement('div');
            item.className = 'urgent-task-item';
            item.innerHTML = `
                <div class="urgent-task-info">
                    <div class="priority-bar prio-${task.priority}"></div>
                    <div class="urgent-title-box">
                        <span class="urgent-title">${escapeHTML(task.title)}</span>
                        <span class="urgent-meta">
                            ${task.assignee ? `Assigned to ${escapeHTML(task.assignee.username)}` : 'Unassigned'} 
                            ${task.due_date ? ` • Due ${formatDate(task.due_date)}` : ''}
                        </span>
                    </div>
                </div>
                <div>
                    <span class="urgent-status-badge badge-${task.status.toLowerCase().replace(' ', '')}">
                        ${task.status}
                    </span>
                </div>
            `;
            item.addEventListener('click', () => openEditTaskModal(task));
            dom.urgentTasksContainer.appendChild(item);
        });
    }

    // ----------------------------------------------------
    // 7. KANBAN BOARD SYSTEM
    // ----------------------------------------------------
    function renderKanbanTab() {
        const tasks = state.activeProjectTasks;
        
        const todoContainer = dom.listTodoCards;
        const progressContainer = dom.listProgressCards;
        const doneContainer = dom.listDoneCards;
        
        todoContainer.innerHTML = '';
        progressContainer.innerHTML = '';
        doneContainer.innerHTML = '';

        const todo = tasks.filter(t => t.status === 'Todo');
        const inProgress = tasks.filter(t => t.status === 'In Progress');
        const done = tasks.filter(t => t.status === 'Done');

        // Update column headers count badges
        dom.countTodo.textContent = todo.length;
        dom.countProgress.textContent = inProgress.length;
        dom.countCompleted.textContent = done.length;

        // Render card helpers
        renderKanbanCards(todo, todoContainer);
        renderKanbanCards(inProgress, progressContainer);
        renderKanbanCards(done, doneContainer);
    }

    function renderKanbanCards(taskList, container) {
        if (taskList.length === 0) {
            container.innerHTML = `
                <div class="subtext text-center" style="padding: 32px 0; text-align: center; border: 1px dashed var(--border-color); border-radius: var(--radius-sm);">
                    No tasks in column
                </div>
            `;
            return;
        }

        taskList.forEach(task => {
            const card = document.createElement('div');
            card.className = 'task-card animate-fade-in';
            
            const isOverdue = task.status !== 'Done' && task.due_date && new Date(task.due_date).getTime() < new Date().setHours(0,0,0,0);
            const initials = task.assignee ? task.assignee.username.substring(0, 2).toUpperCase() : '';
            
            // Build transition controls (Left/Right quick status updates)
            let quickControls = '';
            if (task.status === 'Todo') {
                quickControls = `<button class="btn-card-ctrl" data-action="progress">Start Working <i data-lucide="play" style="width: 10px; height: 10px; display: inline;"></i></button>`;
            } else if (task.status === 'In Progress') {
                quickControls = `
                    <button class="btn-card-ctrl" data-action="todo"><i data-lucide="arrow-left" style="width: 10px; height: 10px; display: inline;"></i> Move Back</button>
                    <button class="btn-card-ctrl" data-action="done">Complete <i data-lucide="check" style="width: 10px; height: 10px; display: inline;"></i></button>
                `;
            } else if (task.status === 'Done') {
                quickControls = `<button class="btn-card-ctrl" data-action="progress"><i data-lucide="rotate-ccw" style="width: 10px; height: 10px; display: inline;"></i> Reopen</button>`;
            }

            card.innerHTML = `
                <div class="task-card-header">
                    <span class="task-card-prio prio-badge-${task.priority}">${task.priority}</span>
                    <span class="task-date ${isOverdue ? 'overdue' : ''}">
                        <i data-lucide="calendar"></i> 
                        ${task.due_date ? formatDate(task.due_date) : 'No due date'}
                    </span>
                </div>
                <h5>${escapeHTML(task.title)}</h5>
                ${task.description ? `<p>${escapeHTML(task.description)}</p>` : ''}
                <div class="task-card-footer">
                    <div class="kanban-controls">
                        ${quickControls}
                    </div>
                    ${task.assignee ? 
                        `<div class="task-member-avatar" title="Assigned to ${escapeHTML(task.assignee.username)}">${initials}</div>` : 
                        `<div class="task-member-unassigned" title="Unassigned"><i data-lucide="user" style="width: 10px; height: 10px;"></i></div>`
                    }
                </div>
            `;
            
            // Clicking the card body opens edit modal
            card.addEventListener('click', (e) => {
                if (e.target.closest('.btn-card-ctrl')) return; // Ignore control buttons clicks
                openEditTaskModal(task);
            });

            // Quick actions listeners
            const controlButtons = card.querySelectorAll('.btn-card-ctrl');
            controlButtons.forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    let nextStatus = 'Todo';
                    if (action === 'progress') nextStatus = 'In Progress';
                    if (action === 'done') nextStatus = 'Done';
                    if (action === 'todo') nextStatus = 'Todo';
                    
                    try {
                        await window.api.updateTask(task.id, { status: nextStatus });
                        showToast(`Task status updated to ${nextStatus}`, 'success');
                        // Reload state
                        selectProject(state.activeProject.id);
                    } catch (err) {
                        showToast(err.message || 'Access denied', 'error');
                    }
                });
            });

            container.appendChild(card);
        });
        lucide.createIcons();
    }

    // ----------------------------------------------------
    // 8. TEAM MEMBERS & USER COLLABORATION
    // ----------------------------------------------------
    function renderTeamTab() {
        const members = state.activeProjectMembers;
        const ownerId = state.activeProject.owner_id;
        
        // Find current user's role in active project
        const userMembership = members.find(m => m.user_id === state.currentUser.id) || 
                               (ownerId === state.currentUser.id ? { role: 'Admin' } : null);
        const currentUserIsAdmin = userMembership && userMembership.role === 'Admin';
        
        dom.teamMembersList.innerHTML = '';

        // Add project owner first as default
        members.forEach(member => {
            const tr = document.createElement('tr');
            
            const isOwner = member.user_id === ownerId;
            const initials = member.username.substring(0, 2).toUpperCase();
            
            // Delete action button: Only active project admins can delete, and owner cannot be deleted
            let actionBtn = '';
            if (currentUserIsAdmin && !isOwner) {
                actionBtn = `
                    <button class="btn btn-outline btn-sm btn-remove-member" data-user-id="${member.user_id}">
                        <i data-lucide="user-minus"></i> Remove
                    </button>
                `;
            }

            tr.innerHTML = `
                <td>
                    <div class="team-member-cell">
                        <div class="task-member-avatar">${initials}</div>
                        <div>
                            <strong>${escapeHTML(member.username)}</strong>
                            ${isOwner ? '<span class="subtext" style="color: var(--color-primary); font-weight: 500; font-size: 10px; margin-left: 4px;">PROJECT OWNER</span>' : ''}
                        </div>
                    </div>
                </td>
                <td>${escapeHTML(member.email)}</td>
                <td>
                    <span class="team-role-badge team-role-${member.role.toLowerCase()}">
                        ${member.role}
                    </span>
                </td>
                <td class="subtext">${formatDate(member.joined_at)}</td>
                <td class="text-right">${actionBtn}</td>
            `;

            // Setup delete listener
            if (currentUserIsAdmin && !isOwner) {
                tr.querySelector('.btn-remove-member').addEventListener('click', async () => {
                    if (confirm(`Are you sure you want to remove ${member.username} from this project?`)) {
                        try {
                            await window.api.removeProjectMember(state.activeProject.id, member.user_id);
                            showToast(`${member.username} removed from project`, 'success');
                            selectProject(state.activeProject.id);
                        } catch (err) {
                            showToast(err.message || 'Failed to remove member', 'error');
                        }
                    }
                });
            }

            dom.teamMembersList.appendChild(tr);
        });
        lucide.createIcons();
    }

    // ----------------------------------------------------
    // 9. MODALS DISPATCH & FORMS HANDLING
    // ----------------------------------------------------
    function openModal(modal) {
        modal.classList.remove('hidden');
    }

    function closeModal(modal) {
        modal.classList.add('hidden');
    }

    function openEditTaskModal(task) {
        // Enforce RBAC rules inside UI:
        // Find current user's role
        const userMembership = state.activeProjectMembers.find(m => m.user_id === state.currentUser.id) || 
                               (state.activeProject.owner_id === state.currentUser.id ? { role: 'Admin' } : null);
        const userRole = userMembership ? userMembership.role : 'Member';
        
        dom.editTaskId.value = task.id;
        dom.editTaskTitle.value = task.title;
        dom.editTaskDesc.value = task.description || '';
        dom.editTaskPriority.value = task.priority;
        dom.editTaskStatus.value = task.status;
        dom.editTaskAssignee.value = task.assignee_id || '';
        dom.editTaskDue.value = task.due_date ? task.due_date.split('T')[0] : '';

        // If user is a Member, disable all admin-only fields in form
        const adminFields = dom.modalEditTask.querySelectorAll('.admin-only-field');
        if (userRole === 'Admin') {
            adminFields.forEach(el => {
                el.classList.remove('hidden');
                // Enable inputs
                const input = el.querySelector('input, select, textarea, button');
                if (input) input.disabled = false;
            });
            dom.editTaskTitle.disabled = false;
            dom.editTaskDesc.disabled = false;
            dom.editTaskPriority.disabled = false;
            dom.editTaskAssignee.disabled = false;
            dom.editTaskDue.disabled = false;
            dom.btnDeleteTask.disabled = false;
        } else {
            adminFields.forEach(el => {
                el.classList.add('hidden');
                // Disable inputs
                const input = el.querySelector('input, select, textarea, button');
                if (input) input.disabled = true;
            });
            dom.editTaskTitle.disabled = true;
            dom.editTaskDesc.disabled = true;
            dom.editTaskPriority.disabled = true;
            dom.editTaskAssignee.disabled = true;
            dom.editTaskDue.disabled = true;
            dom.btnDeleteTask.disabled = true;
        }

        openModal(dom.modalEditTask);
    }

    // Modal click triggers
    dom.btnCreateProjectTrigger.addEventListener('click', () => openModal(dom.modalCreateProject));
    dom.btnCreateProjectZero.addEventListener('click', () => openModal(dom.modalCreateProject));
    dom.btnCreateTaskTrigger.addEventListener('click', () => openModal(dom.modalCreateTask));
    dom.btnInviteMemberTrigger.addEventListener('click', () => openModal(dom.modalInviteMember));

    // Register close triggers for all modals
    dom.btnCloseModals.forEach(btn => {
        btn.addEventListener('click', () => {
            closeModal(dom.modalCreateProject);
            closeModal(dom.modalCreateTask);
            closeModal(dom.modalEditTask);
            closeModal(dom.modalInviteMember);
        });
    });

    // Close on clicking backdrop
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                closeModal(backdrop);
            }
        });
    });

    // --- FORM ACTIONS SUBMIT LISTENERS ---

    // 1. Login Form Submit
    dom.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = dom.loginUsername.value;
        const password = dom.loginPassword.value;
        
        try {
            await window.api.login(username, password);
            showToast('Authentication successful', 'success');
            dom.loginForm.reset();
            loadUserProfile();
        } catch (err) {
            showToast(err.message || 'Login credentials failed', 'error');
        }
    });

    // 2. Signup Form Submit
    dom.signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = dom.signupUsername.value;
        const email = dom.signupEmail.value;
        const password = dom.signupPassword.value;
        
        try {
            await window.api.signup(username, email, password);
            showToast('Account successfully created! Please login.', 'success');
            dom.signupForm.reset();
            // Switch views
            dom.signupCard.classList.add('hidden');
            dom.loginCard.classList.remove('hidden');
        } catch (err) {
            showToast(err.message || 'Failed to register', 'error');
        }
    });

    // 3. Create Project Form
    dom.createProjectForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('project-name').value;
        const desc = document.getElementById('project-desc').value;
        
        try {
            const project = await window.api.createProject(name, desc);
            showToast('Project created successfully', 'success');
            dom.createProjectForm.reset();
            closeModal(dom.modalCreateProject);
            
            // Set newly created project as active project
            await loadProjects();
            selectProject(project.id);
        } catch (err) {
            showToast(err.message || 'Failed to create project', 'error');
        }
    });

    // 4. Create Task Form
    dom.createTaskForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('task-title').value;
        const desc = document.getElementById('task-desc').value;
        const priority = document.getElementById('task-priority').value;
        const status = document.getElementById('task-status').value;
        const assigneeId = document.getElementById('task-assignee').value;
        const dueDate = document.getElementById('task-due').value;

        const taskData = {
            title,
            description: desc || null,
            priority,
            status,
            assignee_id: assigneeId ? parseInt(assigneeId) : null,
            due_date: dueDate ? new Date(dueDate).toISOString() : null
        };

        try {
            await window.api.createTask(state.activeProject.id, taskData);
            showToast('Task added to project backlog', 'success');
            dom.createTaskForm.reset();
            closeModal(dom.modalCreateTask);
            selectProject(state.activeProject.id);
        } catch (err) {
            showToast(err.message || 'Failed to add task', 'error');
        }
    });

    // 5. Edit Task Form
    dom.editTaskForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = dom.editTaskId.value;
        
        // Render current user's role
        const userMembership = state.activeProjectMembers.find(m => m.user_id === state.currentUser.id) || 
                               (state.activeProject.owner_id === state.currentUser.id ? { role: 'Admin' } : null);
        const userRole = userMembership ? userMembership.role : 'Member';
        
        let updateData = {};
        if (userRole === 'Admin') {
            const title = dom.editTaskTitle.value;
            const desc = dom.editTaskDesc.value;
            const priority = dom.editTaskPriority.value;
            const status = dom.editTaskStatus.value;
            const assigneeId = dom.editTaskAssignee.value;
            const dueDate = dom.editTaskDue.value;
            
            updateData = {
                title,
                description: desc || null,
                priority,
                status,
                assignee_id: assigneeId ? parseInt(assigneeId) : null,
                due_date: dueDate ? new Date(dueDate).toISOString() : null
            };
        } else {
            // Member can ONLY update status
            const status = dom.editTaskStatus.value;
            updateData = { status };
        }

        try {
            await window.api.updateTask(id, updateData);
            showToast('Task updated successfully', 'success');
            closeModal(dom.modalEditTask);
            selectProject(state.activeProject.id);
        } catch (err) {
            showToast(err.message || 'Failed to edit task', 'error');
        }
    });

    // 6. Delete Task (Admin only)
    dom.btnDeleteTask.addEventListener('click', async () => {
        const id = dom.editTaskId.value;
        if (confirm('Are you sure you want to permanently delete this task?')) {
            try {
                await window.api.deleteTask(id);
                showToast('Task removed from project', 'success');
                closeModal(dom.modalEditTask);
                selectProject(state.activeProject.id);
            } catch (err) {
                showToast(err.message || 'Failed to delete task', 'error');
            }
        }
    });

    // 7. Invite Member Form
    dom.inviteMemberForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('invite-email').value;
        const role = document.getElementById('invite-role').value;

        try {
            await window.api.addProjectMember(state.activeProject.id, email, role);
            showToast(`Collaborator invited as ${role}`, 'success');
            dom.inviteMemberForm.reset();
            closeModal(dom.modalInviteMember);
            selectProject(state.activeProject.id);
        } catch (err) {
            showToast(err.message || 'User invite failed', 'error');
        }
    });

    // --- OTHER INTERACTIVE LISTENER TRIGGERS ---
    
    // Switch between Login / Signup views in Auth view
    dom.showSignup.addEventListener('click', (e) => {
        e.preventDefault();
        dom.loginCard.classList.add('hidden');
        dom.signupCard.classList.remove('hidden');
    });

    dom.showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        dom.signupCard.classList.add('hidden');
        dom.loginCard.classList.remove('hidden');
    });

    // Logout trigger
    dom.btnLogout.addEventListener('click', () => {
        window.api.logout();
    });

    // Handle token expired (api-unauthorized)
    window.addEventListener('api-unauthorized', () => {
        state.currentUser = null;
        state.activeProject = null;
        state.projects = [];
        showToast('Session expired. Please sign in again.', 'info');
        showAuthView();
    });

    // Navigation Tabs select logic
    dom.navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            dom.navTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            state.activeTab = tab.dataset.tab;
            renderActiveTab();
        });
    });

    // ----------------------------------------------------
    // 10. FORMATTING & STRING UTILS
    // ----------------------------------------------------
    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    function formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    // Cache dynamic inputs for Auth forms
    dom.loginUsername = document.getElementById('login-username');
    dom.loginPassword = document.getElementById('login-password');
    dom.signupUsername = document.getElementById('signup-username');
    dom.signupEmail = document.getElementById('signup-email');
    dom.signupPassword = document.getElementById('signup-password');

    // Boot up application
    initAuth();
});
