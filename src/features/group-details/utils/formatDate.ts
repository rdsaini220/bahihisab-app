const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatDateLabel = (dateStr: string) => {
  const dateObj = new Date(dateStr);
  const now = new Date();
  
  const todayStr = now.toDateString();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();
  
  const targetStr = dateObj.toDateString();
  
  if (targetStr === todayStr) return 'Today';
  if (targetStr === yesterdayStr) return 'Yesterday';
  
  return `${dateObj.getDate()} ${MONTHS[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
};

export const formatTimeLabel = (dateStr: string) => {
  const dateObj = new Date(dateStr);
  let hours = dateObj.getHours();
  const minutes = dateObj.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const minutesStr = minutes < 10 ? '0' + minutes : minutes;
  return `${hours}:${minutesStr} ${ampm}`;
};

export const formatMonthYear = (dateStr: string) => {
  const date = new Date(dateStr);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

