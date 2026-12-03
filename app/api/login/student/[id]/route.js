import { NextResponse } from "next/server";

// const users = [
//     { id: 1, username: "Muneeb", password: "123" },
//     { id: 2, username: "Saidal", password: "1276" },
//     { id: 3, username: "Hamad", password: "13" },
// ];

export async function GET(request,{ params }) {
    
    let students = [{ id: 21, username: "Muneeb", password: "123" },
                    { id: 2, username: "Saidal", password: "1276" },
                    { id: 3, username: "Hamad", password: "13" }]
    
    
    
    

    // const router = useRouter();
    const { id } = await params
    
    if (isNaN(id)) {
        return NextResponse.json({ success: false, message: "Invalid ID", data:[] });
    }
    
    
    
    let a = students.filter((s)=> s.id === Number(id))

    if(a.length < 1) {
        return NextResponse.json({ success: false, message: "Student not found", data:[] });
    }

    // return NextResponse.json({ message: "Login successful", students });
    return NextResponse.json({ success: true, message: "success", data: a });

   }
