// -- ของเดิม--
async function placeOrder(orderId, items) {

    for (const item of items) {

        const product = await db.query(

            `SELECT stock FROM menu WHERE id = ${item.id}`),

        if (product.stock >= item.qty) {

            await db.query(`UPDATE menu SET stock = stock - ${item.qty} WHERE id = ${item.id}`);//,

        }
    }
    await Order.create({ id: orderId, status: 'confirmed' });


}

// 1. ปัญหา N+1 query 
// เกิดจากการใช้ for loop แล้วมีการดึงข้อมูลแยกกันซ้ำๆ ถ้า ลูกค้าสั่ง order มา N ครั้ง แปลว่า
//  จะต้องวิ่งไปกลับ select database N ครั้ง และ update N ครั้ง รวมเป็น 2N 

// 2.ปัญหา Race Condition (สต็อกติดลบ)
// จากที่ code มีการ อ่านก่อน แล้วค่อย update ค่า ถ้าเกิดมี stock แค่ 1 แต่ลูกค้า 2 คนกดสั่งซื้อพร้อมหรือใกล้ๆเคียงกัน 
// จะทำให้เกิดการ หักสินค้า 2 รอบ ทั้งๆที่มี 1 stock ทำให้เป็น -1 

// 3. การขาด Transaction 
// ด้วยความที่ใช้เป็น loop ตัว items ทำให้ถ้าเกิด มีการสั่ง item 1 2  สมมุติ 1 สั่งได้ มีการลบ stock แล้ว แต่ 2 ดัน error 
// จะทำให้ item 1 ถูกหักไปฟรี ไม่มีการสร้าง order.create

//--โค้ดใหม๋--

async function placeOrder(orderId, items) {
    const transaction = await db.beginTransaction();
    
    try {
        for (const item of items) {
            const result = await transaction.query(
                `UPDATE menu SET stock = stock - ? WHERE id = ? AND stock >= ?`,
                [item.qty, item.id, item.qty]
            );
            
            if (result.affectedRows === 0) {
                throw new Error(`สต็อกสินค้าไอเทม ${item.id} ไม่เพียงพอ หรือระบุ ID ผิดพลาด`);
            }
        }
        
        await Order.create({ id: orderId, status: 'confirmed' }, { transaction });
        await transaction.commit(); 
        
    } catch (error) {
        await transaction.rollback(); 
        throw error;
    }
}