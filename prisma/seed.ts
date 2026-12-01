import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PRODUCTS = [
  {
    sku: "PTT-MAXSPEED4T-10X08L",
    brand: "PTT Lubricants",
    name: "ขายส่งยกลัง ปตท. แม็กซ์สปีด 4ที #40 (Max Speed 4T SAE 40) ขนาด 10x0.8 ลิตร",
    viscosity: "SAE 40",
    baseType: "MINERAL",
    vehicleTypes: "MOTORCYCLE",
    fuelTypes: "GASOLINE",
    minMileage: 0,
    maxMileage: 200000,
    volumeLiters: 8.0,
    price: 950,
    stock: 90,
    imageUrl: "https://down-th.img.susercontent.com/file/th-11134207-7qukz-lfgcovzdzsfi00",
    description:
      "น้ำมันเครื่องมอเตอร์ไซค์ 4 จังหวะ ปตท. แม็กซ์สปีด 4T SAE 40 ขายส่งยกลัง 10 ขวด x 0.8 ลิตร เหมาะสำหรับรถจักรยานยนต์ 4 จังหวะทุกรุ่นทุกยี่ห้อ และใช้ได้กับเกียร์รถ 2 จังหวะ มาตรฐาน API SF แท้ 100% จากตัวแทนจำหน่าย PTTOR",
    highlights: "ขายส่งยกลัง 10x0.8L, มาตรฐาน API SF, รักษาความสะอาดป้องกันโคลน, แท้ 100% PTTOR",
  },
  {
    sku: "PTT-MAXSPEED4T-10X1L",
    brand: "PTT Lubricants",
    name: "ขายส่งยกลัง ปตท. แม็กซ์สปีด 4ที #40 (Max Speed 4T SAE 40) ขนาด 10x1 ลิตร",
    viscosity: "SAE 40",
    baseType: "MINERAL",
    vehicleTypes: "MOTORCYCLE",
    fuelTypes: "GASOLINE",
    minMileage: 0,
    maxMileage: 200000,
    volumeLiters: 10.0,
    price: 1250,
    stock: 98,
    imageUrl: "https://down-th.img.susercontent.com/file/th-11134207-7qukz-lfgcovzdzsfi00",
    description:
      "น้ำมันเครื่องมอเตอร์ไซค์ 4 จังหวะ ปตท. แม็กซ์สปีด 4T SAE 40 ขายส่งยกลัง 10 ขวด x 1 ลิตร เหมาะสำหรับรถจักรยานยนต์ 4 จังหวะทุกรุ่นทุกยี่ห้อ และใช้ได้กับเกียร์รถ 2 จังหวะ มาตรฐาน API SF แท้ 100% จากตัวแทนจำหน่าย PTTOR",
    highlights: "ขายส่งยกลัง 10x1L, มาตรฐาน API SF, รักษาความสะอาดป้องกันโคลน, แท้ 100% PTTOR",
  },
  {
    sku: "PTT-4T-10W30-10X08L",
    brand: "PTT Lubricants",
    name: "ยกลัง PTT น้ำมันเครื่อง ปตท.หัวฉีด 4T 10W-30 ขนาด 0.8 ลิตร (ลัง x10 ขวด)",
    viscosity: "10W-30",
    baseType: "SEMI_SYNTHETIC",
    vehicleTypes: "MOTORCYCLE",
    fuelTypes: "GASOLINE",
    minMileage: 0,
    maxMileage: 200000,
    volumeLiters: 8.0,
    price: 1500,
    stock: 9,
    imageUrl: "https://down-th.img.susercontent.com/file/sg-11134201-7rdvq-lyj71ltl54x8a7",
    description:
      "น้ำมันเครื่องมอเตอร์ไซค์ ปตท. หัวฉีด 4T เบอร์ความหนืด 10W-30 ขนาด 0.8 ลิตร ขายส่งยกลัง 10 ขวด เหมาะสำหรับรถจักรยานยนต์ 4 จังหวะระบบหัวฉีดทุกรุ่น สินค้าล็อตใหม่ แท้ 100%",
    highlights: "ขายส่งยกลัง 10x0.8L, เบอร์ 10W-30 สำหรับมอเตอร์ไซค์หัวฉีดทุกรุ่น, สินค้าล็อตใหม่",
  },
  {
    sku: "PTT-CH4TAT-10W40-10X08L",
    brand: "PTT Lubricants",
    name: "(ยกลัง 10 ขวด) น้ำมันเครื่อง PTT CHALLENGER 4T AT 10W-40 ขนาด 0.8 ลิตร + น้ำมันเกียร์ฟรี 120 มล.",
    viscosity: "10W-40",
    baseType: "SEMI_SYNTHETIC",
    vehicleTypes: "MOTORCYCLE",
    fuelTypes: "GASOLINE",
    minMileage: 0,
    maxMileage: 200000,
    volumeLiters: 8.0,
    price: 1885,
    stock: 5,
    imageUrl: "https://down-th.img.susercontent.com/file/th-11134207-81ztn-muj3404xkmiw35",
    description:
      "น้ำมันเครื่อง PTT CHALLENGER 4T AT 10W-40 สำหรับรถมอเตอร์ไซค์ออโตเมติก (Scooter) 4 จังหวะ ขายส่งยกลัง 10 ขวด x 0.8 ลิตร แถมฟรีน้ำมันเกียร์ PTT CHALLENGER GEAR AT 120 มล. มาตรฐาน JASO MB / API SL เหมาะกับ Scoopy, Click, PCX, Forza, Grand Filano, Aerox และรถออโต้ทุกรุ่น",
    highlights: "ยกลัง 10x0.8L + ฟรีน้ำมันเกียร์ 120 มล., มาตรฐาน JASO MB / API SL สำหรับรถออโต้",
  },
];

async function main() {
  for (const product of PRODUCTS) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: product,
      create: product,
    });
  }
  console.log(`Seeded ${PRODUCTS.length} real shop products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
