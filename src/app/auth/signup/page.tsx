'use client'

import React, { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline"
import { createUser } from "@/lib/database"
import { useRouter } from "next/navigation"
import Navbar from "@/components/blocks/navigation"
import { toast } from "sonner"

type SignupFormData = {
  name: string;
  email: string;
  password: string;
};

const Register = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState<SignupFormData>({
    name: "",
    email: "",
    password: ""
  });

  useEffect(() => {
    document.title = "Hack on COD | Sign Up";
  }, []);

  const handleChange = (field: keyof SignupFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const togglePasswordVisibility = () => {
    setIsPasswordShown(prev => !prev);
    if (passwordInput.current) {
      passwordInput.current.type = isPasswordShown ? "password" : "text";
    }
  };

  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      const response = await createUser(formData.email, formData.password, formData.name);
      if (response) {
        toast.success("Account created successfully!");
        router.push("/auth/login");
      }
    } catch (error) {
      toast.error("An error occurred while creating the account");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <section className="min-h-screen flex items-center justify-center">
        <div className="flex max-w-5xl w-full gap-4 items-center">
          <div className="hidden md:flex aspect-square w-1/2 items-center justify-center rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-900">
            <a href="https://www.hackoncod.com" className="flex items-center gap-2">
              <svg width="96" height="96" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                <g clipPath="url(#clip0_231_648)">
                  <path clipRule="evenodd" d="M100 33.6449C92.7738 33.6449 86.9159 39.5028 86.9159 46.729H53.271C53.271 20.9213 74.1923 0 100 0C125.808 0 146.729 20.9213 146.729 46.729C146.729 72.5367 125.808 93.4579 100 93.4579V59.8131C107.226 59.8131 113.084 53.9551 113.084 46.729C113.084 39.5028 107.226 33.6449 100 33.6449ZM166.355 100C166.355 92.7738 160.497 86.9159 153.271 86.9159L153.271 53.271C179.079 53.271 200 74.1923 200 100C200 125.808 179.079 146.729 153.271 146.729C127.463 146.729 106.542 125.808 106.542 100H140.187C140.187 107.226 146.045 113.084 153.271 113.084C160.497 113.084 166.355 107.226 166.355 100ZM46.729 113.084C39.5028 113.084 33.6449 107.226 33.6449 100C33.6449 92.7738 39.5028 86.9159 46.729 86.9159C53.9551 86.9159 59.8131 92.7738 59.8131 100H93.4579C93.4579 74.1923 72.5367 53.271 46.729 53.271C20.9213 53.271 0 74.1923 0 100C0 125.808 20.9213 146.729 46.729 146.729V113.084ZM100 166.355C107.226 166.355 113.084 160.497 113.084 153.271H146.729C146.729 179.079 125.808 200 100 200C74.1923 200 53.271 179.079 53.271 153.271C53.271 127.463 74.1923 106.542 100 106.542L100 140.187C92.7738 140.187 86.9159 146.045 86.9159 153.271C86.9159 160.497 92.7738 166.355 100 166.355Z" fill="url(#paint0_linear_231_648)" />
                </g>
                <defs>
                  <linearGradient id="paint0_linear_231_648" x1="100" y1="0" x2="100" y2="200" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#52525B" />
                    <stop offset="1" stopColor="#171717" />
                  </linearGradient>
                  <clipPath id="clip0_231_648">
                    <rect width="200" height="200" fill="white" />
                  </clipPath>
                </defs>
              </svg>
            </a>
          </div>

          <div className="w-full md:w-1/2 flex flex-col items-center justify-center gap-4">
            <a href="https://www.hackoncod.com" className="flex-col items-center justify-center mx-auto gap-2">
              <span className="text-lg font-semibold tracking-tighter mt-4">
                Create an account
              </span>
            </a>

            <div className="w-80 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Enter your name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  placeholder="Enter your email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    placeholder="Enter your password"
                    type={isPasswordShown ? "text" : "password"}
                    ref={passwordInput}
                    onChange={(e) => handleChange("password", e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                  >
                    {isPasswordShown ? (
                      <EyeSlashIcon className="w-5 h-5" />
                    ) : (
                      <EyeIcon className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <Button 
                className="w-full mt-4" 
                onClick={handleSubmit}
                disabled={isLoading}
              >
                <span className="text-sm font-semibold">
                  {isLoading ? 'Creating account...' : 'Create account'}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Register;