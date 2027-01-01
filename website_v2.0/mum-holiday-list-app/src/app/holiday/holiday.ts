import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';

interface Holidays {
  name: string;
  date: Date;
}

@Component({
  imports: [DatePipe],
  selector: 'app-holiday',
  styleUrl: './holiday.css',
  templateUrl: './holiday.html',
})
export class Holiday implements OnInit {
  // Other properties
  intSrNo: number = 0;

  currentHoliday: any = null;
  upcomingHoliday: any = null;

  tableHeader: string[] = ['Sr.No.', 'Month', 'Date', 'Day', 'Holiday'];

  // Holiday data, loaded from public/data/holidays.json
  tableData: any[] = [];
  year = new Date().getFullYear();
  isLoaded = false;

  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private holidays: Holidays[] = [];

  private loadHolidays(): void {
    this.http.get<{ date: string; name: string }[]>('data/holidays.json').subscribe({
      next: (items) => {
        this.holidays = items
          .map((item) => ({ name: item.name, date: this.parseDate(item.date) }))
          .sort((a, b) => a.date.getTime() - b.date.getTime());

        this.buildTable();
        this.getHolidayInfo();
        this.isLoaded = true;
        this.cdr.markForCheck();
      },
      error: (error) => console.error('Could not load holidays.json', error),
    });
  }

  // 'yyyy-MM-dd' as local time (new Date(string) would treat it as UTC)
  private parseDate(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  // Show only the current year. Old years are never displayed.
  private buildTable(): void {
    this.year = new Date().getFullYear();
    this.tableData = [];

    for (const holiday of this.holidays.filter((h) => h.date.getFullYear() === this.year)) {
      const monthName = holiday.date.toLocaleDateString('en-US', { month: 'long' });
      let month = this.tableData.at(-1);

      if (month?.strMonthName !== monthName) {
        month = { strMonthName: monthName, strHolidayName: [], HolidayDate: [] };
        this.tableData.push(month);
      }

      month.strHolidayName.push(holiday.name);
      month.HolidayDate.push(holiday.date);
    }
  }

  // Get day name from date
  getDay(date: Date): string {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
    });
  }

  // Get serial number
  getSrNo(monthIndex: number, holidayIndex: number): number {
    let count = 0;

    for (let i = 0; i < monthIndex; i++) {
      count += this.tableData[i].strHolidayName.length;
    }

    return count + holidayIndex + 1;
  }

  // Normalize date (remove time)
  private normalizeDate(date: Date): Date {
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  }

  // Get today's holiday and next upcoming holiday
  getHolidayInfo(): void {
    const today = this.normalizeDate(new Date());

    const allHolidays = this.holidays;

    // Find today's holiday
    this.currentHoliday = allHolidays.find((h) => h.date.getTime() === today.getTime()) || null;

    // Find the next future holiday (exclude today)
    this.upcomingHoliday = allHolidays.find((h) => h.date.getTime() > today.getTime()) || null;
  }

  // Check if holiday is today
  isTodayHoliday(date: Date): boolean {
    if (!this.currentHoliday) return false;

    return this.normalizeDate(date).getTime() === this.currentHoliday.date.getTime();
  }

  // Check if holiday is the next upcoming holiday
  isUpcomingHoliday(date: Date): boolean {
    if (!this.upcomingHoliday) return false;

    return this.normalizeDate(date).getTime() === this.upcomingHoliday.date.getTime();
  }

  // Check if holiday is in the past
  isPastHoliday(date: Date): boolean {
    const today = this.normalizeDate(new Date());

    return this.normalizeDate(date).getTime() < today.getTime();
  }

  ngOnInit(): void {
    this.loadHolidays();
  }
}
