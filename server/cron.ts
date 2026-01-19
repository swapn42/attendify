import cron from 'node-cron';
import { storage } from './storage';
import { format, startOfMonth, endOfMonth, differenceInCalendarDays } from 'date-fns';

export function startCronJobs() {
  console.log("Starting Cron Jobs...");

  // 1. Weekly Reminder (Every Friday at 5 PM)
  cron.schedule('0 17 * * 5', async () => {
    console.log("[CRON] Running Weekly Reminder...");
    await checkAndSendReminders(false);
  });

  // 2. Strong Reminder (Last 5 days of month, every day at 10 AM)
  // Logic: Check if today is within last 5 days of month
  cron.schedule('0 10 * * *', async () => {
    const today = new Date();
    const lastDay = endOfMonth(today);
    const daysLeft = differenceInCalendarDays(lastDay, today);
    
    if (daysLeft <= 5) {
      console.log("[CRON] Running End-of-Month Strong Reminder...");
      await checkAndSendReminders(true);
    }
  });
}

async function checkAndSendReminders(isUrgent: boolean) {
  const users = await storage.getAllUsersWithSettings();
  const today = new Date();
  const start = format(startOfMonth(today), 'yyyy-MM-dd');
  const end = format(endOfMonth(today), 'yyyy-MM-dd');

  for (const user of users) {
    if (!user.settings.remindersEnabled) continue;

    const attendance = await storage.getAttendanceForMonth(user.id, start, end);
    const count = attendance.length;
    const target = user.settings.monthlyTarget;

    if (count < target) {
      const remaining = target - count;
      if (isUrgent) {
        console.log(`[EMAIL ALERT] URGENT: User ${user.email}, you need ${remaining} more days to reach your target of ${target}! Only a few days left!`);
      } else {
        console.log(`[EMAIL ALERT] Reminder: User ${user.email}, you are at ${count}/${target} days. Keep it up!`);
      }
    }
  }
}
