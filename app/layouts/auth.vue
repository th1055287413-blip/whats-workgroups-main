<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 dark:from-slate-900 via-slate-200 dark:via-slate-800 to-slate-100 dark:to-slate-900 relative overflow-hidden">
    <div class="absolute inset-0 overflow-hidden">
      <div class="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
      <div class="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
    </div>
    <slot />
  </div>
</template>
