# Agent Frontend Scaffolding Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 初始化 Nuxt 3 專案，安裝並配置所有核心套件，建立目錄結構、API client、auth store、layout、route middleware，跑起 dev server 確認一切正常。

**Architecture:** Nuxt 3 file-based routing + Nuxt UI 元件庫 + Pinia 狀態管理。API 透過 composable 封裝 `$fetch`，統一處理 token 注入與錯誤攔截。Layout 分為 `default`（有 sidebar）和 `auth`（無 sidebar，登入用）。

**Tech Stack:** Nuxt 3, Nuxt UI (Tailwind v4), Pinia, @nuxtjs/i18n, Biome, oxlint

---

### Task 1: Init Nuxt Project

**Files:**
- Create: `package.json`, `nuxt.config.ts`, `tsconfig.json`, `app.vue`

**Step 1: 建立 Nuxt 專案**

```bash
cd /home/dva/workspace/loan-mono/workspace
pnpm dlx nuxi@latest init . --force --packageManager pnpm
```

`--force` 因為目錄已有 tech.md 和 docs/。

**Step 2: 確認可啟動**

```bash
pnpm dev
```

Expected: dev server 啟動，瀏覽器看到 Nuxt Welcome 頁面。確認後 Ctrl+C 停止。

**Step 3: Commit**

```bash
git init
git add -A
git commit -m "chore: init nuxt project"
```

---

### Task 2: Install Dependencies

**Files:**
- Modify: `package.json`

**Step 1: 安裝 Nuxt UI（含 Tailwind v4）**

```bash
pnpm dlx nuxi@latest module add ui
```

**Step 2: 安裝 Pinia**

```bash
pnpm dlx nuxi@latest module add pinia
```

**Step 3: 安裝 i18n**

```bash
pnpm dlx nuxi@latest module add i18n
```

**Step 4: 安裝 Biome + oxlint**

```bash
pnpm add -D @biomejs/biome oxlint
```

**Step 5: 安裝其他工具**

```bash
pnpm add -D @nuxt/icon
pnpm dlx nuxi@latest module add icon
```

**Step 6: Commit**

```bash
git add -A
git commit -m "chore: install nuxt-ui, pinia, i18n, biome, oxlint, icon"
```

---

### Task 3: Configure Biome + oxlint

**Files:**
- Create: `biome.json`
- Modify: `package.json`（scripts）

**Step 1: 初始化 Biome**

```bash
pnpm biome init
```

**Step 2: 寫入 biome.json**

```json
{
  "$schema": "https://biomejs.dev/schemas/2.0.0/schema.json",
  "organizeImports": {
    "enabled": true
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true
    }
  },
  "files": {
    "ignore": [
      "node_modules",
      ".nuxt",
      ".output",
      "dist"
    ]
  },
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  }
}
```

**Step 3: 新增 scripts 到 package.json**

在 `package.json` 的 `scripts` 加入：

```json
{
  "scripts": {
    "lint": "biome check --write . && oxlint .",
    "lint:check": "biome check . && oxlint .",
    "format": "biome format --write ."
  }
}
```

**Step 4: 執行 lint 確認正常**

```bash
pnpm lint:check
```

Expected: 無嚴重錯誤。

**Step 5: Commit**

```bash
git add biome.json package.json
git commit -m "chore: configure biome and oxlint"
```

---

### Task 4: Configure Nuxt

**Files:**
- Modify: `nuxt.config.ts`
- Create: `app.config.ts`
- Create: `app/assets/css/main.css`

**Step 1: 寫入 nuxt.config.ts**

```ts
export default defineNuxtConfig({
  future: {
    compatibilityVersion: 4,
  },
  compatibilityDate: '2025-05-15',
  devtools: { enabled: true },

  modules: [
    '@nuxt/ui',
    '@pinia/nuxt',
    '@nuxtjs/i18n',
    '@nuxt/icon',
  ],

  css: ['~/assets/css/main.css'],

  ui: {
    theme: {
      colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'],
    },
  },

  i18n: {
    locales: [
      { code: 'zh-TW', name: '繁體中文', file: 'zh-TW.json' },
      { code: 'en', name: 'English', file: 'en.json' },
    ],
    defaultLocale: 'zh-TW',
    lazy: true,
    langDir: 'locales/',
    strategy: 'no_prefix',
  },

  runtimeConfig: {
    public: {
      apiBase: '/api/agent',
    },
  },
})
```

**Step 2: 寫入 app.config.ts**

```ts
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'cyan',
      secondary: 'sky',
      success: 'green',
      info: 'blue',
      warning: 'amber',
      error: 'red',
    },
  },
})
```

> 使用 Tailwind 內建的 cyan 色系作為 primary，對應 design system 的 `#0891B2`。

**Step 3: 寫入 main.css**

```css
@import "tailwindcss";
@import "@nuxt/ui";
```

**Step 4: 確認 dev server 正常啟動**

```bash
pnpm dev
```

Expected: 無錯誤，能看到頁面。

**Step 5: Commit**

```bash
git add nuxt.config.ts app.config.ts app/assets/css/main.css
git commit -m "chore: configure nuxt, nuxt-ui theme, i18n, runtime config"
```

---

### Task 5: Set Up Directory Structure + i18n Files

**Files:**
- Create: 多個目錄與空檔案

**Step 1: 建立目錄結構**

```bash
mkdir -p app/composables
mkdir -p app/stores
mkdir -p app/layouts
mkdir -p app/middleware
mkdir -p app/pages/accounts/[id]/chats/[jid]
mkdir -p app/pages/user-data
mkdir -p app/pages/members/[id]
mkdir -p app/pages/profile
mkdir -p app/components/chat
mkdir -p app/components/common
mkdir -p app/components/layout
mkdir -p app/types
mkdir -p i18n/locales
```

**Step 2: 建立 i18n locale 檔案**

`i18n/locales/zh-TW.json`:

```json
{
  "common": {
    "login": "登入",
    "logout": "登出",
    "save": "儲存",
    "cancel": "取消",
    "confirm": "確認",
    "delete": "刪除",
    "edit": "編輯",
    "search": "搜尋",
    "loading": "載入中...",
    "noData": "無資料"
  },
  "nav": {
    "accounts": "我的帳號",
    "userData": "客戶資料",
    "members": "組員管理",
    "profile": "個人設定"
  },
  "auth": {
    "username": "帳號",
    "password": "密碼",
    "loginTitle": "Agent Portal",
    "loginError": "帳號或密碼錯誤",
    "oldPassword": "目前密碼",
    "newPassword": "新密碼",
    "confirmPassword": "確認密碼",
    "changePassword": "修改密碼",
    "savePassword": "儲存密碼"
  },
  "accounts": {
    "title": "我的帳號",
    "pushName": "暱稱",
    "phoneNumber": "電話",
    "messageCount": "訊息數",
    "status": "狀態",
    "connected": "已連線",
    "disconnected": "已離線"
  },
  "chat": {
    "sendMessage": "發送",
    "inputPlaceholder": "輸入訊息...",
    "revoked": "已收回",
    "deleted": "已刪除",
    "edited": "已編輯",
    "copy": "複製文字",
    "reply": "回覆",
    "revoke": "收回訊息",
    "deleteMsg": "刪除訊息",
    "sentByAdmin": "管理員發送",
    "sentByAgent": "業務員發送"
  },
  "members": {
    "title": "組員管理",
    "addMember": "新增組員",
    "editMember": "編輯組員",
    "resetPassword": "重置密碼",
    "assignAccounts": "帳號分配",
    "removeMember": "刪除組員",
    "enable": "啟用",
    "disable": "停用",
    "removeConfirm": "刪除後該組員的帳號分配將自動解除，確定要刪除嗎？"
  },
  "memberAccounts": {
    "title": "{name} 的帳號分配",
    "assigned": "已分配帳號",
    "addAssign": "新增分配",
    "remove": "移除",
    "unassigned": "未分配",
    "currentlyAssigned": "目前：{name}",
    "confirmAssign": "確認分配 ({count})"
  },
  "userData": {
    "title": "客戶資料",
    "searchPlaceholder": "搜尋姓名/電話...",
    "notFilled": "未填寫"
  },
  "profile": {
    "title": "個人設定",
    "personalInfo": "個人資訊",
    "role": "角色",
    "workgroup": "工作組",
    "leader": "組長",
    "member": "組員"
  }
}
```

`i18n/locales/en.json`:

```json
{
  "common": {
    "login": "Login",
    "logout": "Logout",
    "save": "Save",
    "cancel": "Cancel",
    "confirm": "Confirm",
    "delete": "Delete",
    "edit": "Edit",
    "search": "Search",
    "loading": "Loading...",
    "noData": "No Data"
  },
  "nav": {
    "accounts": "My Accounts",
    "userData": "User Data",
    "members": "Members",
    "profile": "Settings"
  },
  "auth": {
    "username": "Username",
    "password": "Password",
    "loginTitle": "Agent Portal",
    "loginError": "Invalid username or password",
    "oldPassword": "Current Password",
    "newPassword": "New Password",
    "confirmPassword": "Confirm Password",
    "changePassword": "Change Password",
    "savePassword": "Save Password"
  },
  "accounts": {
    "title": "My Accounts",
    "pushName": "Name",
    "phoneNumber": "Phone",
    "messageCount": "Messages",
    "status": "Status",
    "connected": "Connected",
    "disconnected": "Disconnected"
  },
  "chat": {
    "sendMessage": "Send",
    "inputPlaceholder": "Type a message...",
    "revoked": "Revoked",
    "deleted": "Deleted",
    "edited": "Edited",
    "copy": "Copy Text",
    "reply": "Reply",
    "revoke": "Revoke Message",
    "deleteMsg": "Delete Message",
    "sentByAdmin": "Sent by Admin",
    "sentByAgent": "Sent by Agent"
  },
  "members": {
    "title": "Members",
    "addMember": "Add Member",
    "editMember": "Edit Member",
    "resetPassword": "Reset Password",
    "assignAccounts": "Assign Accounts",
    "removeMember": "Delete Member",
    "enable": "Enable",
    "disable": "Disable",
    "removeConfirm": "The member's assigned accounts will be unlinked. Are you sure?"
  },
  "memberAccounts": {
    "title": "{name}'s Account Assignment",
    "assigned": "Assigned Accounts",
    "addAssign": "Add Assignment",
    "remove": "Remove",
    "unassigned": "Unassigned",
    "currentlyAssigned": "Current: {name}",
    "confirmAssign": "Confirm ({count})"
  },
  "userData": {
    "title": "User Data",
    "searchPlaceholder": "Search name/phone...",
    "notFilled": "Not filled"
  },
  "profile": {
    "title": "Settings",
    "personalInfo": "Personal Info",
    "role": "Role",
    "workgroup": "Workgroup",
    "leader": "Leader",
    "member": "Member"
  }
}
```

**Step 3: Commit**

```bash
git add -A
git commit -m "chore: set up directory structure and i18n locale files"
```

---

### Task 6: Create TypeScript Types

**Files:**
- Create: `app/types/api.ts`

**Step 1: 定義所有 API 型別**

`app/types/api.ts`:

```ts
// Common
export interface ApiResponse<T> {
  code: number
  message?: string
  data: T
}

export interface PaginatedData<T> {
  list: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export type PaginatedResponse<T> = ApiResponse<PaginatedData<T>>

// Auth
export interface Agent {
  id: number
  username: string
  real_name: string
  phone: string
  workgroup_id: number
  role: 'leader' | 'member'
  status: 'active' | 'inactive'
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginData {
  token: string
  agent: Agent
}

export interface ChangePasswordRequest {
  old_password: string
  new_password: string
}

// Account
export interface Account {
  id: number
  phone_number: string
  push_name: string
  status: 'connected' | 'disconnected'
  avatar: string
  is_online: boolean
  last_seen: string
  message_count: number
  created_at: string
}

// Chat
export interface Chat {
  id: number
  account_id: number
  jid: string
  name: string
  avatar: string
  last_message: string
  last_time: string
  unread_count: number
  is_group: boolean
  archived: boolean
}

// Message
export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'sticker'
export type SenderType = 'admin' | 'agent' | ''
export type SendStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed'

export interface Message {
  id: number
  account_id: number
  chat_id: number
  message_id: string
  from_jid: string
  to_jid: string
  content: string
  type: MessageType
  media_url: string
  timestamp: string
  is_from_me: boolean
  is_read: boolean
  send_status: SendStatus
  is_revoked: boolean
  is_edited: boolean
  sent_by_admin_id: number | null
  sender_type: SenderType
}

export interface SendTextRequest {
  to_jid: string
  content: string
}

export interface SendMediaRequest {
  to_jid: string
  media_type: 'image' | 'video' | 'audio' | 'document'
  media_url: string
  caption?: string
  file_name?: string
}

// Member
export interface Member {
  id: number
  username: string
  real_name: string
  phone: string
  workgroup_id: number
  role: 'member'
  status: 'active' | 'inactive'
  last_login_at: string
  last_login_ip: string
  created_at: string
}

export interface CreateMemberRequest {
  username: string
  password: string
  real_name?: string
  phone?: string
}

export interface UpdateMemberRequest {
  real_name?: string
  phone?: string
  status?: 'active' | 'inactive'
}

export interface AssignAccountsRequest {
  account_ids: number[]
}

// User Data
export interface BasicInfo {
  name: string
  idNumber: string
  education: 'college' | 'bachelor' | 'master' | 'doctor'
  maritalStatus: 'single' | 'married' | 'divorced'
  monthlyIncome: 'below30k' | '30k-50k' | '50k-100k' | 'above100k'
  occupation: string
}

export interface HouseInfo {
  hasHouse: 'yes' | 'no'
  propertyType: string
  area: string
  purchasePrice: string
  currentValue: string
  loanStatus: string
  remainingLoan: string
}

export interface CreditCardInfo {
  hasCreditCard: 'yes' | 'no'
  creditLimit: string
  cardUsageDuration: string
  repaymentRecord: string
}

export interface CarInfo {
  hasVehicle: 'yes' | 'no'
  brand: string
  model: string
  purchasePrice: string
  currentValue: string
}

export interface BankInfo {
  bankName: string
  accountNumber: string
}

export interface UserData {
  id: number
  phone: string
  basic_info: BasicInfo | null
  house_info: HouseInfo | null
  credit_card_info: CreditCardInfo | null
  car_info: CarInfo | null
  bank_info: BankInfo | null
  shop_info: unknown | null
  created_at: string
  updated_at: string
}
```

**Step 2: Commit**

```bash
git add app/types/api.ts
git commit -m "chore: define api types"
```

---

### Task 7: Create API Client Composable

**Files:**
- Create: `app/composables/useApi.ts`

**Step 1: 寫入 useApi composable**

```ts
import type { ApiResponse, PaginatedResponse } from '~/types/api'

export function useApi() {
  const config = useRuntimeConfig()
  const token = useCookie('auth_token')

  const apiFetch = $fetch.create({
    baseURL: config.public.apiBase,
    onRequest({ options }) {
      if (token.value) {
        options.headers.set('Authorization', `Bearer ${token.value}`)
      }
    },
    onResponseError({ response }) {
      if (response.status === 401) {
        token.value = null
        navigateTo('/login')
      }
    },
  })

  return {
    get: <T>(url: string, params?: Record<string, unknown>) =>
      apiFetch<ApiResponse<T>>(url, { method: 'GET', params }),

    getPaginated: <T>(url: string, params?: Record<string, unknown>) =>
      apiFetch<PaginatedResponse<T>>(url, { method: 'GET', params }),

    post: <T>(url: string, body?: unknown) =>
      apiFetch<ApiResponse<T>>(url, { method: 'POST', body }),

    put: <T>(url: string, body?: unknown) =>
      apiFetch<ApiResponse<T>>(url, { method: 'PUT', body }),

    del: (url: string, body?: unknown) =>
      apiFetch<void>(url, { method: 'DELETE', body }),
  }
}
```

> 使用 `useCookie` 而非 localStorage，因為 Nuxt SSR 相容且自動 reactive。

**Step 2: Commit**

```bash
git add app/composables/useApi.ts
git commit -m "feat: add api client composable with auth header injection"
```

---

### Task 8: Create Auth Store

**Files:**
- Create: `app/stores/auth.ts`

**Step 1: 寫入 auth store**

```ts
import type { Agent, LoginRequest } from '~/types/api'

export const useAuthStore = defineStore('auth', () => {
  const token = useCookie('auth_token')
  const agent = ref<Agent | null>(null)

  const isLoggedIn = computed(() => !!token.value)
  const isLeader = computed(() => agent.value?.role === 'leader')

  async function login(credentials: LoginRequest) {
    const api = useApi()
    const res = await api.post<{ token: string; agent: Agent }>('/auth/login', credentials)
    token.value = res.data.token
    agent.value = res.data.agent
  }

  async function logout() {
    const api = useApi()
    try {
      await api.post('/auth/logout')
    } finally {
      token.value = null
      agent.value = null
      navigateTo('/login')
    }
  }

  async function fetchProfile() {
    const api = useApi()
    const res = await api.get<Agent>('/auth/profile')
    agent.value = res.data
  }

  async function changePassword(oldPassword: string, newPassword: string) {
    const api = useApi()
    await api.post('/auth/change-password', {
      old_password: oldPassword,
      new_password: newPassword,
    })
  }

  return {
    token,
    agent,
    isLoggedIn,
    isLeader,
    login,
    logout,
    fetchProfile,
    changePassword,
  }
})
```

**Step 2: Commit**

```bash
git add app/stores/auth.ts
git commit -m "feat: add auth store with login, logout, profile"
```

---

### Task 9: Create Route Middleware

**Files:**
- Create: `app/middleware/auth.global.ts`

**Step 1: 寫入 auth middleware**

```ts
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore()

  // 登入頁不需驗證
  if (to.path === '/login') {
    if (auth.isLoggedIn) {
      return navigateTo('/accounts')
    }
    return
  }

  // 未登入跳轉登入頁
  if (!auth.isLoggedIn) {
    return navigateTo('/login')
  }

  // 非 Leader 不可訪問 /members
  if (to.path.startsWith('/members') && !auth.isLeader) {
    return navigateTo('/accounts')
  }
})
```

**Step 2: Commit**

```bash
git add app/middleware/auth.global.ts
git commit -m "feat: add global auth route middleware"
```

---

### Task 10: Create Layouts

**Files:**
- Create: `app/layouts/default.vue`
- Create: `app/layouts/auth.vue`
- Create: `app/components/layout/AppSidebar.vue`
- Create: `app/components/layout/AppTopbar.vue`
- Create: `app/components/layout/BottomNav.vue`

**Step 1: 建立 auth layout（登入頁用）**

`app/layouts/auth.vue`:

```vue
<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50">
    <slot />
  </div>
</template>
```

**Step 2: 建立 AppSidebar**

`app/components/layout/AppSidebar.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
const auth = useAuthStore()

const navItems = computed(() => {
  const items = [
    { label: t('nav.accounts'), icon: 'i-lucide-smartphone', to: '/accounts' },
    { label: t('nav.userData'), icon: 'i-lucide-users', to: '/user-data' },
  ]

  if (auth.isLeader) {
    items.push({ label: t('nav.members'), icon: 'i-lucide-user-cog', to: '/members' })
  }

  items.push({ label: t('nav.profile'), icon: 'i-lucide-settings', to: '/profile' })

  return items
})
</script>

<template>
  <nav class="flex flex-col h-full w-60 border-r border-gray-200 bg-white">
    <div class="p-4 border-b border-gray-200">
      <h1 class="text-lg font-semibold text-primary">
        Agent Portal
      </h1>
    </div>

    <ul class="flex-1 p-2 space-y-1">
      <li v-for="item in navItems" :key="item.to">
        <NuxtLink
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
          active-class="bg-primary/10 text-primary font-medium"
        >
          <UIcon :name="item.icon" class="size-5" />
          {{ item.label }}
        </NuxtLink>
      </li>
    </ul>

    <div class="p-4 border-t border-gray-200">
      <div class="text-sm text-gray-500 truncate">
        {{ auth.agent?.real_name || auth.agent?.username }}
      </div>
    </div>
  </nav>
</template>
```

**Step 3: 建立 AppTopbar**

`app/components/layout/AppTopbar.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
const auth = useAuthStore()
</script>

<template>
  <header class="h-14 border-b border-gray-200 bg-white flex items-center justify-between px-4">
    <div>
      <slot name="left" />
    </div>
    <div class="flex items-center gap-2">
      <UButton
        :label="t('common.logout')"
        variant="ghost"
        color="neutral"
        icon="i-lucide-log-out"
        @click="auth.logout()"
      />
    </div>
  </header>
</template>
```

**Step 4: 建立 BottomNav（Mobile）**

`app/components/layout/BottomNav.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
const auth = useAuthStore()

const navItems = computed(() => {
  const items = [
    { label: t('nav.accounts'), icon: 'i-lucide-smartphone', to: '/accounts' },
    { label: t('nav.userData'), icon: 'i-lucide-users', to: '/user-data' },
  ]

  if (auth.isLeader) {
    items.push({ label: t('nav.members'), icon: 'i-lucide-user-cog', to: '/members' })
  }

  items.push({ label: t('nav.profile'), icon: 'i-lucide-settings', to: '/profile' })

  return items
})
</script>

<template>
  <nav class="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-50">
    <div class="flex justify-around items-center h-14">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="flex flex-col items-center gap-0.5 text-xs text-gray-500"
        active-class="text-primary"
      >
        <UIcon :name="item.icon" class="size-5" />
        {{ item.label }}
      </NuxtLink>
    </div>
  </nav>
</template>
```

**Step 5: 建立 default layout**

`app/layouts/default.vue`:

```vue
<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Desktop: sidebar -->
    <aside class="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col">
      <AppSidebar />
    </aside>

    <!-- Main -->
    <div class="lg:pl-60">
      <AppTopbar />
      <main class="p-4 lg:p-6 pb-20 lg:pb-6">
        <slot />
      </main>
    </div>

    <!-- Mobile: bottom nav -->
    <BottomNav />
  </div>
</template>
```

**Step 6: Commit**

```bash
git add app/layouts/ app/components/layout/
git commit -m "feat: add default and auth layouts with sidebar, topbar, bottom nav"
```

---

### Task 11: Create Login Page + app.vue

**Files:**
- Modify: `app/app.vue`
- Create: `app/pages/login.vue`
- Create: `app/pages/accounts.vue`（placeholder）

**Step 1: 更新 app.vue**

```vue
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
```

**Step 2: 建立 login page**

`app/pages/login.vue`:

```vue
<script setup lang="ts">
definePageMeta({
  layout: 'auth',
})

const { t } = useI18n()
const auth = useAuthStore()

const form = reactive({
  username: '',
  password: '',
})
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(form)
    navigateTo('/accounts')
  } catch (e: unknown) {
    error.value = t('auth.loginError')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-sm mx-auto px-4">
    <UCard>
      <template #header>
        <div class="text-center">
          <h1 class="text-2xl font-bold text-primary">
            {{ t('auth.loginTitle') }}
          </h1>
        </div>
      </template>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <UAlert
          v-if="error"
          color="error"
          :title="error"
          icon="i-lucide-alert-circle"
        />

        <UFormField :label="t('auth.username')">
          <UInput
            v-model="form.username"
            :placeholder="t('auth.username')"
            icon="i-lucide-user"
            autofocus
          />
        </UFormField>

        <UFormField :label="t('auth.password')">
          <UInput
            v-model="form.password"
            type="password"
            :placeholder="t('auth.password')"
            icon="i-lucide-lock"
          />
        </UFormField>

        <UButton
          type="submit"
          :label="t('common.login')"
          block
          :loading="loading"
        />
      </form>
    </UCard>
  </div>
</template>
```

**Step 3: 建立 accounts placeholder**

`app/pages/accounts.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">
      {{ t('accounts.title') }}
    </h1>
    <p class="mt-2 text-gray-500">
      TODO
    </p>
  </div>
</template>
```

**Step 4: 啟動 dev server 確認完整流程**

```bash
pnpm dev
```

Expected:
- 訪問 `/` → 被 middleware 重導到 `/login`
- 看到登入頁面（置中卡片、帳號密碼欄位）
- Sidebar / layout 正常渲染

**Step 5: Commit**

```bash
git add app/app.vue app/pages/
git commit -m "feat: add login page and accounts placeholder"
```

---

### Task 12: Create Remaining Page Placeholders

**Files:**
- Create: 所有剩餘頁面的 placeholder

**Step 1: 建立所有 placeholder 頁面**

`app/pages/user-data.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">{{ t('userData.title') }}</h1>
    <p class="mt-2 text-gray-500">TODO</p>
  </div>
</template>
```

`app/pages/profile.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">{{ t('profile.title') }}</h1>
    <p class="mt-2 text-gray-500">TODO</p>
  </div>
</template>
```

`app/pages/members/index.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">{{ t('members.title') }}</h1>
    <p class="mt-2 text-gray-500">TODO</p>
  </div>
</template>
```

`app/pages/members/[id]/accounts.vue`:

```vue
<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">{{ t('memberAccounts.title', { name: route.params.id }) }}</h1>
    <p class="mt-2 text-gray-500">TODO</p>
  </div>
</template>
```

`app/pages/accounts/[id]/chats/index.vue`:

```vue
<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">Chats - Account {{ route.params.id }}</h1>
    <p class="mt-2 text-gray-500">TODO</p>
  </div>
</template>
```

`app/pages/accounts/[id]/chats/[jid].vue`:

```vue
<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">Messages - {{ route.params.jid }}</h1>
    <p class="mt-2 text-gray-500">TODO</p>
  </div>
</template>
```

**Step 2: 確認所有路由正常**

```bash
pnpm dev
```

手動訪問每個路由確認不報錯。

**Step 3: Commit**

```bash
git add app/pages/
git commit -m "feat: add placeholder pages for all routes"
```

---

### Task 13: Final Verification

**Step 1: Lint 全專案**

```bash
pnpm lint
```

Expected: 無錯誤。

**Step 2: Type check**

```bash
pnpm nuxi typecheck
```

Expected: 無型別錯誤。

**Step 3: Build 測試**

```bash
pnpm build
```

Expected: 成功 build。

**Step 4: 最終 Commit**

修復 lint / typecheck 發現的問題後：

```bash
git add -A
git commit -m "chore: fix lint and type check issues"
```
