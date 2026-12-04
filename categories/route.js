import {NextResponse} from 'next/server';
import {connection} from "mongoose";
import dbconnection from "@/lib/db"
import Category from "@/models/Category";


export async function GET(){
    try{
    await dbconnection();
    const categories = await Category.find({}.sort({createdAt:-1}));
    return NextResponse.json({success:true, data:categories}, {status:200});
    }
    catch(error){
        return NextResponse.json({success:false, message:error.message});
    }
}


export async function POST(request){
    try{
        await dbconnection();
        const body = await request.json();
        const newCategory = await Category.create({
            id:body.id,
            name:body.name,
            status:body.status || "active"
        });
        return NextResponse.json({success:true, data:newCategory}, {status:201});
    }
    catch(error){
        return NextResponse.json({success:false, message:error.message},{status:400});
    }
}


