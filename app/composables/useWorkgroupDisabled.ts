const show = ref(false);

export function useWorkgroupDisabled() {
  function trigger() {
    show.value = true;
  }

  function dismiss() {
    show.value = false;
  }

  return { show: readonly(show), trigger, dismiss };
}
