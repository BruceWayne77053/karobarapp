import {NextResponse} from 'next/server';
import dbconnection from "@/lib/db"
import Category from "@/models/Category";


export async function GET(){
    try{
    await dbconnection();
    const Product = await Category.find({}.sort({createdAt:-1}));
    return NextResponse.json({success:true, data:Product}, {status:200});
    }
    catch(error){
        return NextResponse.json({success:false, message:error.message});
    }
}


export async function POST(request){
    try{
        await dbconnection();
        const body = await request.json();
        const newProduct = await Product.create({
            sku:body.sku,
            name:body.name,
            price:body.price,
            details:body.details,
            images:body.images,
            cid:body.cid,
            status:body.status || "active"
        });
        return NextResponse.json({success:true, data:newProduct}, {status:201});
    }
    catch(error){
        return NextResponse.json({success:false, message:error.message},{status:400});
    }
}


