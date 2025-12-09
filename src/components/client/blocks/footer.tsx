'use client'

import Link from "next/link"
import React, { useEffect, useState } from "react"

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()
  const [currentTime, setCurrentTime] = useState(
    new Date().toLocaleTimeString()
  )

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  return (
    <footer className="w-full border rounded-2xl p-6 mt-[6em]">
      <div className="relative overflow-hidden h-[60px] flex items-center justify-center">
        <h2 className="text-[6em] font-bold leading-[0.85] tracking-tight">
            Hackoncod.com
        </h2>
      </div>
      <div className="flex flex-col items-center text-center sm:flex-row sm:justify-between sm:text-left text-muted-foreground text-xs mt-6">
        <p>© Hackoncod.com {currentYear}</p>
        <p>Time → {currentTime}</p>
        <Link href="/contact" className="hover:underline">Contact us</Link>
      </div>
    </footer>
  )
}