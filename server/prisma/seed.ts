import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import type { ReportStatus, Severity } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedReport {
  title: string;
  location: string;
  detail: string;
  severity: Severity;
}

const categories = [
  { name: 'ไฟฟ้า', icon: '💡' },
  { name: 'ถนนและทางเท้า', icon: '🛣️' },
  { name: 'น้ำท่วมและน้ำประปา', icon: '💧' },
  { name: 'ขยะและสิ่งแวดล้อม', icon: '🗑️' },
  { name: 'ความปลอดภัย', icon: '🚨' },
  { name: 'สาธารณสุข', icon: '🏥' },
] as const;

const users = [
  { name: 'สมชาย ใจดี', email: 'somchai@example.com' },
  { name: 'สมหญิง รักชุมชน', email: 'somying@example.com' },
  { name: 'วิชัย พัฒนา', email: 'wichai@example.com' },
  { name: 'มานี มีสุข', email: 'manee@example.com' },
  { name: 'ประเสริฐ สุขใจ', email: 'prasert@example.com' },
];

// index = category order above
const reportsByCategory: SeedReport[][] = [
  [
    { title: 'ไฟถนนดับหลายดวง', location: 'ซอยลาดพร้าว 71', detail: 'ไฟถนนดับต่อเนื่องกว่า 1 สัปดาห์ ทางมืดมาก', severity: 'HIGH' },
    { title: 'สายไฟห้อยต่ำเกือบถึงพื้น', location: 'ถนนสุขุมวิท 101', detail: 'สายไฟหย่อนลงมาเสี่ยงอันตรายต่อคนเดินเท้า', severity: 'HIGH' },
    { title: 'หม้อแปลงมีเสียงดังผิดปกติ', location: 'หมู่บ้านสุขสันต์', detail: 'มีเสียงดังและมีกลิ่นไหม้เป็นระยะ', severity: 'HIGH' },
    { title: 'ไฟฟ้าดับบ่อยช่วงเย็น', location: 'ตลาดนัดบางกะปิ', detail: 'ไฟตกและดับเกือบทุกวันช่วง 17.00-19.00 น.', severity: 'MEDIUM' },
    { title: 'เสาไฟเอียงเสี่ยงล้ม', location: 'ถนนรามคำแหง 24', detail: 'เสาไฟเอียงหลังฝนตกหนัก ใกล้โรงเรียน', severity: 'HIGH' },
    { title: 'ไฟทางเดินในสวนสาธารณะเสีย', location: 'สวนสาธารณะหนองบอน', detail: 'ไฟทางเดินดับ ผู้ออกกำลังกายตอนเย็นไม่ปลอดภัย', severity: 'LOW' },
    { title: 'ตู้ไฟฟ้าสาธารณะเปิดค้าง', location: 'ซอยพัฒนาการ 20', detail: 'ฝาตู้ไฟเปิดค้าง เด็กเล่นแถวนั้นเสี่ยงไฟดูด', severity: 'MEDIUM' },
  ],
  [
    { title: 'ถนนเป็นหลุมขนาดใหญ่', location: 'ถนนบางนา-ตราด กม.5', detail: 'หลุมลึกประมาณ 30 ซม. มอเตอร์ไซค์ล้มบ่อย', severity: 'HIGH' },
    { title: 'ทางเท้าแตกชำรุด', location: 'หน้าตลาดสดมีนบุรี', detail: 'กระเบื้องทางเท้าแตก ผู้สูงอายุสะดุดล้ม', severity: 'MEDIUM' },
    { title: 'ฝาท่อระบายน้ำหาย', location: 'ซอยอ่อนนุช 17', detail: 'ฝาท่อหายไปหลายจุด เสี่ยงตกท่อ', severity: 'HIGH' },
    { title: 'ไม่มีทางม้าลายหน้าโรงเรียน', location: 'โรงเรียนวัดบางนา', detail: 'เด็กข้ามถนนลำบาก รถวิ่งเร็ว', severity: 'HIGH' },
    { title: 'ถนนทรุดตัวหลังฝนตก', location: 'ถนนเลียบคลองสอง', detail: 'พื้นถนนทรุดเป็นแอ่ง รถเล็กผ่านลำบาก', severity: 'MEDIUM' },
    { title: 'ป้ายจราจรล้มทับทางเท้า', location: 'สี่แยกบางกะปิ', detail: 'ป้ายล้มขวางทางเท้ามาหลายวัน', severity: 'LOW' },
    { title: 'สะพานลอยบันไดชำรุด', location: 'สะพานลอยหน้าห้างเดอะมอลล์', detail: 'ขั้นบันไดแตก ราวจับหลวม', severity: 'MEDIUM' },
  ],
  [
    { title: 'น้ำท่วมขังหลังฝนตกนาน', location: 'ซอยเพชรเกษม 48', detail: 'น้ำท่วมสูง 40 ซม. ไม่ระบายภายในหลายชั่วโมง', severity: 'HIGH' },
    { title: 'ท่อประปาแตกน้ำพุ่ง', location: 'ถนนศรีนครินทร์ 12', detail: 'ท่อประปาแตก น้ำไหลนองถนนตั้งแต่เช้า', severity: 'HIGH' },
    { title: 'น้ำประปาขุ่นและมีกลิ่น', location: 'หมู่บ้านพฤกษา 3', detail: 'น้ำมีสีขุ่นเหลือง ไม่สามารถใช้ดื่มได้', severity: 'MEDIUM' },
    { title: 'คลองตื้นเขินน้ำไม่ไหล', location: 'คลองแสนแสบ ช่วงมีนบุรี', detail: 'มีตะกอนและผักตบชวาเต็มคลอง น้ำระบายช้า', severity: 'MEDIUM' },
    { title: 'น้ำประปาไม่ไหลทั้งซอย', location: 'ซอยรัชดา 36', detail: 'ไม่มีน้ำประปามา 2 วันแล้ว', severity: 'HIGH' },
    { title: 'ท่อระบายน้ำอุดตัน', location: 'ตลาดบางแค', detail: 'ท่อตันจากขยะและคราบมัน น้ำเน่าเหม็น', severity: 'MEDIUM' },
    { title: 'น้ำรั่วจากมิเตอร์น้ำ', location: 'ซอยสุทธิสาร 5', detail: 'มิเตอร์น้ำรั่วซึมตลอดเวลา สิ้นเปลืองน้ำ', severity: 'LOW' },
  ],
  [
    { title: 'กองขยะสะสมริมถนน', location: 'ซอยสวนผัก 2', detail: 'ขยะไม่ได้เก็บมา 1 สัปดาห์ กลิ่นเหม็นมาก', severity: 'MEDIUM' },
    { title: 'ถังขยะสาธารณะเต็มล้น', location: 'ตลาดนัดจตุจักร', detail: 'ถังขยะล้น มีแมลงวันและหนู', severity: 'MEDIUM' },
    { title: 'เผาขยะในที่โล่ง', location: 'ที่ดินว่างข้างวัดบางเขน', detail: 'มีการเผาขยะทุกเย็น ควันรบกวนชุมชน', severity: 'MEDIUM' },
    { title: 'ทิ้งขยะลงคลอง', location: 'คลองลาดพร้าว', detail: 'มีคนทิ้งขยะและถุงพลาสติกลงคลองเป็นประจำ', severity: 'HIGH' },
    { title: 'ต้นไม้ใหญ่กิ่งหักขวางทาง', location: 'ถนนพหลโยธิน 52', detail: 'กิ่งไม้หักหลังพายุ ขวางช่องจราจร', severity: 'MEDIUM' },
    { title: 'เสียงดังจากโรงงานรบกวนชุมชน', location: 'ซอยนิคมอุตสาหกรรมบางชัน', detail: 'โรงงานเปิดเครื่องจักรดังตลอดคืน', severity: 'LOW' },
    { title: 'ที่ทิ้งขยะอันตรายไม่มี', location: 'หมู่บ้านเมืองเอก', detail: 'ไม่มีจุดทิ้งแบตเตอรี่และหลอดไฟเก่าในชุมชน', severity: 'LOW' },
  ],
  [
    { title: 'สุนัขจรจัดจำนวนมาก', location: 'ซอยแจ้งวัฒนะ 14', detail: 'สุนัขจรจัดรวมฝูง เคยมีเด็กถูกกัด', severity: 'HIGH' },
    { title: 'กล้องวงจรปิดชำรุด', location: 'ป้อมยามหน้าหมู่บ้านสุขใจ', detail: 'กล้องใช้งานไม่ได้ เกิดเหตุขโมยหลายครั้ง', severity: 'MEDIUM' },
    { title: 'ซอยเปลี่ยวไม่มีไฟส่องสว่าง', location: 'ซอยบางบอน 5', detail: 'ซอยมืด เสี่ยงต่อการถูกทำร้ายตอนกลางคืน', severity: 'HIGH' },
    { title: 'รถจอดขวางทางเข้าออกบ้าน', location: 'ซอยงามวงศ์วาน 25', detail: 'มีรถจอดกีดขวางทางเข้าออกเป็นประจำ', severity: 'LOW' },
    { title: 'แก๊งวัยรุ่นแข่งรถยามดึก', location: 'ถนนวงแหวนรอบนอก', detail: 'เสียงดังและอันตรายต่อผู้ใช้ถนน', severity: 'HIGH' },
    { title: 'ทางข้ามรถไฟไม่มีเครื่องกั้น', location: 'ทางข้ามรถไฟบางซื่อ', detail: 'ไม่มีไม้กั้นและสัญญาณเตือนรถไฟ', severity: 'HIGH' },
  ],
  [
    { title: 'น้ำขังเป็นแหล่งเพาะลูกน้ำยุงลาย', location: 'ซอยประชาอุทิศ 45', detail: 'พบลูกน้ำจำนวนมาก มีผู้ป่วยไข้เลือดออกในซอย', severity: 'HIGH' },
    { title: 'ศูนย์สาธารณสุขชุมชนขาดแคลนยา', location: 'ศูนย์สุขภาพชุมชนบางพลัด', detail: 'ยาพื้นฐานหมดบ่อย ผู้สูงอายุต้องเดินทางไกล', severity: 'MEDIUM' },
    { title: 'ตลาดสดสุขอนามัยไม่ดี', location: 'ตลาดสดคลองเตย', detail: 'พื้นเปียกแฉะ เศษอาหารตกค้างและมีกลิ่นเหม็น', severity: 'MEDIUM' },
    { title: 'ขาดรถพยาบาลฉุกเฉินในพื้นที่', location: 'ตำบลบางเสาธง', detail: 'รถพยาบาลมาถึงช้า ต้องรอเกิน 30 นาที', severity: 'HIGH' },
    { title: 'ร้านอาหารไม่มีที่กำจัดน้ำมันใช้แล้ว', location: 'ถนนข้าวสาร', detail: 'เทน้ำมันลงท่อระบายน้ำ ทำให้ท่ออุดตัน', severity: 'LOW' },
    { title: 'ห้องน้ำสาธารณะสกปรกและชำรุด', location: 'สวนสาธารณะลุมพินี', detail: 'ห้องน้ำไม่มีน้ำ ประตูเสีย ไม่ปลอดภัย', severity: 'MEDIUM' },
  ],
];

const statuses: ReportStatus[] = ['PENDING', 'IN_PROGRESS', 'RESOLVED'];

// illustrations served by the client from client/public/images/reports/
//   <cat>.jpg = photo sent with the report, <cat>-working.jpg = work in progress, <cat>-fixed.jpg = after the fix
const categoryImages = ['electric', 'road', 'water', 'trash', 'safety', 'health'];
const img = (catIndex: number, kind: '' | 'working' | 'fixed' = ''): string =>
  `/images/reports/${categoryImages[catIndex] ?? 'road'}${kind ? `-${kind}` : ''}.jpg`;

// what staff write when a report moves forward (one line per category)
const staffMessages: { inProgress: string; resolved: string }[] = [
  { inProgress: 'ประสานการไฟฟ้านครหลวงแล้ว ทีมช่างจะเข้าตรวจสอบภายใน 2 วัน', resolved: 'ช่างเปลี่ยนอุปกรณ์และทดสอบระบบไฟเรียบร้อย' },
  { inProgress: 'ส่งเรื่องให้ฝ่ายโยธาเขตแล้ว ตั้งแนวกั้นเตือนผู้ใช้ทางชั่วคราว', resolved: 'ฝ่ายโยธาซ่อมผิวทางและติดตั้งป้ายเตือนเรียบร้อย' },
  { inProgress: 'ประสานการประปาและฝ่ายระบายน้ำ นำเครื่องสูบน้ำเข้าพื้นที่', resolved: 'ซ่อมท่อและลอกท่อระบายน้ำแล้ว น้ำไหลปกติ' },
  { inProgress: 'แจ้งฝ่ายรักษาความสะอาดเขต จัดรถเก็บขยะเพิ่มรอบ', resolved: 'เก็บขยะและทำความสะอาดพื้นที่เรียบร้อย เพิ่มรอบเก็บเป็นสัปดาห์ละ 3 ครั้ง' },
  { inProgress: 'ประสานสถานีตำรวจและฝ่ายเทศกิจ ลงพื้นที่สำรวจแล้ว', resolved: 'ติดตั้งไฟส่องสว่างและกล้องวงจรปิดเพิ่ม ตำรวจเพิ่มรอบตรวจ' },
  { inProgress: 'ศูนย์สาธารณสุขรับเรื่องแล้ว นัดลงพื้นที่สัปดาห์นี้', resolved: 'พ่นยากำจัดยุงและปรับปรุงพื้นที่เรียบร้อย' },
];

// what members write when they report progress (by target status)
const memberMessages: { working: string[]; fixed: string[] }[] = [
  {
    working: ['เห็นรถกระเช้าของการไฟฟ้ามาจอดซ่อมเมื่อเช้า', 'ช่างกำลังเปลี่ยนหลอดไฟอยู่ครับ ปิดถนนครึ่งเลน'],
    fixed: ['เมื่อคืนไฟติดครบทุกดวงแล้วครับ', 'ไฟกลับมาสว่างแล้ว เดินกลับบ้านสบายขึ้นมาก'],
  },
  {
    working: ['มีเจ้าหน้าที่มาตั้งแนวกั้นและเริ่มขุดแล้ว', 'เห็นคนงานกำลังเทยางมะตอยอยู่'],
    fixed: ['ถนนเรียบแล้ว รถวิ่งผ่านได้ปกติ', 'ซ่อมเสร็จแล้วครับ ไม่มีหลุมแล้ว'],
  },
  {
    working: ['รถสูบน้ำของเขตมาจอดสูบน้ำตั้งแต่บ่ายนี้', 'เห็นเจ้าหน้าที่ประปากำลังขุดซ่อมท่อ'],
    fixed: ['น้ำลดหมดแล้ว ถนนแห้งเดินได้ปกติ', 'น้ำประปาไหลแรงตามปกติแล้วครับ'],
  },
  {
    working: ['รถเก็บขยะมาเก็บเมื่อเช้า แต่ยังเหลืออีกกอง', 'เจ้าหน้าที่กำลังเก็บขยะอยู่ตอนนี้'],
    fixed: ['เก็บขยะหมดแล้ว พื้นที่สะอาดขึ้นมาก', 'ไม่มีกลิ่นเหม็นแล้ว ถังขยะว่างแล้วครับ'],
  },
  {
    working: ['เห็นช่างกำลังติดตั้งไฟและกล้องในซอย', 'มีเจ้าหน้าที่เทศกิจมาสำรวจพื้นที่แล้ว'],
    fixed: ['ตอนนี้ซอยสว่างแล้ว มีกล้องติดตั้งเรียบร้อย', 'ไม่มีปัญหาแล้วครับ ตำรวจมาตรวจทุกคืน'],
  },
  {
    working: ['เจ้าหน้าที่สาธารณสุขมาพ่นยากันยุงเมื่อวาน', 'เห็นทีมงานกำลังปรับปรุงพื้นที่อยู่'],
    fixed: ['ปรับปรุงเสร็จแล้ว สะอาดขึ้นมาก', 'ไม่พบลูกน้ำแล้ว ทุกอย่างเรียบร้อยครับ'],
  },
];

// pending requests shown on the admin "รายงานสถานะ" page: [category, current status, how many members reported]
const requestPlan: [number, ReportStatus, number][] = [
  [0, 'PENDING', 4],
  [2, 'IN_PROGRESS', 3],
  [1, 'PENDING', 3],
  [3, 'IN_PROGRESS', 2],
  [4, 'PENDING', 2],
  [5, 'IN_PROGRESS', 1],
  [1, 'IN_PROGRESS', 1],
  [3, 'PENDING', 1],
];

const HOUR = 60 * 60 * 1000;

async function main(): Promise<void> {
  await prisma.statusRequest.deleteMany();
  await prisma.reportUpdate.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.report.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const userHash = await bcrypt.hash('password123', 10);
  const adminHash = await bcrypt.hash('admin1234', 10);
  const admin = await prisma.user.create({
    data: { name: 'ผู้ดูแลระบบ', email: 'admin@example.com', passwordHash: adminHash, role: 'ADMIN' },
  });
  const createdUsers = await Promise.all(
    users.map((u) => prisma.user.create({ data: { ...u, passwordHash: userHash } })),
  );
  const createdCategories = await Promise.all(
    categories.map((data) => prisma.category.create({ data })),
  );

  const now = Date.now();
  const created: { id: number; catIndex: number; status: ReportStatus; authorId: number; createdAt: Date }[] = [];
  // the first resolved reports per category are closed by a member's approved request (see below)
  const closedByMember = new Set<number>();
  let n = 0;
  for (const [catIndex, list] of reportsByCategory.entries()) {
    const category = createdCategories[catIndex];
    const msg = staffMessages[catIndex];
    if (!category || !msg) continue;
    for (const item of list) {
      const author = createdUsers[n % createdUsers.length];
      if (!author) continue;
      const status = statuses[n % statuses.length] ?? 'PENDING';
      const createdAt = new Date(now - (n + 1) * 36 * HOUR);
      const age = now - createdAt.getTime();
      const at = (part: number): Date => new Date(createdAt.getTime() + age * part);

      // timeline: every report starts with "รับแจ้งปัญหา", then staff steps up to its current status
      const updates: { status: ReportStatus; message: string; actorId: number; createdAt: Date }[] = [
        { status: 'PENDING', message: 'รับแจ้งปัญหา', actorId: author.id, createdAt },
      ];
      if (status !== 'PENDING') {
        updates.push({ status: 'IN_PROGRESS', message: msg.inProgress, actorId: admin.id, createdAt: at(0.3) });
      }
      const memberCloses = status === 'RESOLVED' && n % 2 === 0;
      if (status === 'RESOLVED') {
        const closer = createdUsers[(n + 2) % createdUsers.length] ?? author;
        updates.push({
          status: 'RESOLVED',
          message: memberCloses ? (memberMessages[catIndex]?.fixed[0] ?? msg.resolved) : msg.resolved,
          actorId: memberCloses ? closer.id : admin.id,
          createdAt: at(0.7),
        });
      }

      const report = await prisma.report.create({
        data: {
          title: item.title,
          description: item.detail,
          location: item.location,
          imageUrl: img(catIndex),
          resolvedImageUrl: status === 'RESOLVED' ? img(catIndex, 'fixed') : null,
          severity: item.severity,
          status,
          categoryId: category.id,
          authorId: author.id,
          createdAt,
          updates: { create: updates },
        },
      });
      created.push({ id: report.id, catIndex, status, authorId: author.id, createdAt });
      if (memberCloses) {
        closedByMember.add(report.id);
        // the approved request that closed it (history only, not shown as pending)
        const closer = createdUsers[(n + 2) % createdUsers.length] ?? author;
        await prisma.statusRequest.create({
          data: {
            reportId: report.id,
            requesterId: closer.id,
            status: 'RESOLVED',
            message: memberMessages[catIndex]?.fixed[0] ?? msg.resolved,
            imageUrl: img(catIndex, 'fixed'),
            state: 'APPROVED',
            reviewerId: admin.id,
            reviewedAt: at(0.7),
            createdAt: at(0.65),
          },
        });
      }

      // each report gets 0-4 distinct votes (respects @@unique([userId, reportId]))
      const voters = createdUsers.slice(0, n % 5);
      if (voters.length > 0) {
        await prisma.vote.createMany({
          data: voters.map((u) => ({ userId: u.id, reportId: report.id })),
        });
      }
      n++;
    }
  }

  // pending requests: members who are not the author, newest a few hours ago
  const used = new Set<number>();
  let pendingCount = 0;
  for (const [planIndex, [catIndex, status, count]] of requestPlan.entries()) {
    const target = created.find((r) => r.catIndex === catIndex && r.status === status && !used.has(r.id));
    const messages = memberMessages[catIndex];
    if (!target || !messages) continue;
    used.add(target.id);
    const members = createdUsers.filter((u) => u.id !== target.authorId);
    for (let i = 0; i < count; i++) {
      const member = members[(planIndex + i) % members.length];
      if (!member) continue;
      // PENDING reports: members mostly say work has started; the 3rd+ says it is already fixed
      const next: ReportStatus = status === 'PENDING' && i < 2 ? 'IN_PROGRESS' : 'RESOLVED';
      const pool = next === 'IN_PROGRESS' ? messages.working : messages.fixed;
      await prisma.statusRequest.create({
        data: {
          reportId: target.id,
          requesterId: member.id,
          status: next,
          message: pool[i % pool.length] ?? 'มีความคืบหน้าแล้ว',
          imageUrl: img(catIndex, next === 'IN_PROGRESS' ? 'working' : 'fixed'),
          // earlier members saw work starting, later ones saw it finished
          createdAt: new Date(now - (planIndex * 7 + (count - i) * 3) * HOUR),
        },
      });
      pendingCount++;
    }
  }

  // a couple of rejected requests (history only): photo did not match the report
  for (const r of created.filter((x) => x.status === 'PENDING' && !used.has(x.id)).slice(0, 2)) {
    const member = createdUsers.find((u) => u.id !== r.authorId);
    if (!member) continue;
    await prisma.statusRequest.create({
      data: {
        reportId: r.id,
        requesterId: member.id,
        status: 'RESOLVED',
        message: 'น่าจะซ่อมเสร็จแล้วครับ',
        imageUrl: img(r.catIndex),
        state: 'REJECTED',
        reviewerId: admin.id,
        reviewedAt: new Date(now - 2 * HOUR),
        createdAt: new Date(now - 6 * HOUR),
      },
    });
  }

  console.log(
    `Seeded ${createdUsers.length} users, ${createdCategories.length} categories, ${n} reports, ` +
      `${pendingCount} pending status requests on ${used.size} reports (${closedByMember.size} closed by members)`,
  );
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
