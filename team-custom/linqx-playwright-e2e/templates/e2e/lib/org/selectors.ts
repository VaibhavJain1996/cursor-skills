/**
 * Admin Users and org-detect selectors from frac-pro-ops unified_uat e6d2e02b5c.
 * Source-read only. Planner and Healer confirmation is required on live QA.
 * Keep every org/user selector in this module.
 */
export const ORG_SELECTORS = {
  currentUserApi: '/api/auth/auth/user',
  localStorageUserKey: 'user',
  adminUsersRoutes: ['admin/users', 'admin/user'] as const,
  logoutRoute: 'logout',
  searchInput: 'app-common-searchbox input.search-input',
  searchIcon: '#searchIcon',
  createUserButton: 'button:has-text("Create New User")',
  editUserLink: 'a:has-text("Edit")',
  dialog: '.modal-dialog, ngb-modal-window',
  firstName: 'input[formControlName="firstName"]',
  lastName: 'input[formControlName="lastName"]',
  title: 'input[formControlName="title"]',
  userName: 'app-unique-value-input input, input[formControlName="userNameForm"]',
  organizationDropdown: 'app-xops-dropdown[formControlName="organizationId"]',
  organizationDisplay: 'app-xops-dropdown[formControlName="organizationId"] .xops-dropdown-display',
  organizationOption: '.xops-dropdown-option',
  organizationOptionName: '.xops-dropdown-option-name',
  // Password is hidden on create (`*ngIf="mainForm.get('id').value"`). It appears only when editing.
  password: 'input[formControlName="password"][type="password"]',
  saveUser: 'button[type="submit"]:has-text("Save User")',
  statusDropdown: 'app-xops-dropdown[formControlName="status"]',
} as const;

export const ORG_RIGHTS_MISSING =
  'Test user cannot see the Organization dropdown. CarboAdmin or operator-org admin rights are required.';
