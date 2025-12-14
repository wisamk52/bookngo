const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

const timeStringToMinutes = (timeString) => {
  if (!timePattern.test(timeString)) {
    throw new Error('Invalid time format. Expected HH:MM');
  }

  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTimeString = (minutes) => {
  const normalized = Math.max(0, Math.min(23 * 60 + 59, minutes));
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

module.exports = {
  timePattern,
  timeStringToMinutes,
  minutesToTimeString,
};
