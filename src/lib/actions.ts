"use server";

import { redirect } from "next/navigation";

export async function logoutAction() {
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (response.ok) {
      redirect('/dashboard');
    } else {
      console.error('Logout failed:', await response.text());
      redirect('/dashboard');
    }
  } catch (error) {
    console.error('Logout error:', error);
    redirect('/dashboard');
  }
}
