import Image from "next/image";

export default function BlockedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 text-center">
      <Image src="https://media.tenor.com/vz0qBjDyUpwAAAAM/khat.gif" alt="Blocked" width={250} height={250} className="mx-auto rounded-3xl" />
        <div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Access Restricted
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Your account has been permanently suspended.
          </p>
        </div>
        <div className="mt-8 space-y-4">
          <div className="bg-red-50 border border-red-200 rounded-3xl p-4">
            <div className="flex flex-col">
                <h3 className="text-sm font-medium text-red-800">
                  Account Permanent Suspended
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>
                    Your access to this platform has been permanently restricted. 
                    Please contact support if you believe this is an error.
                  </p>
                </div>
            </div>
          </div>
          
          <div className="text-xs text-gray-500">
            <p>Error Code: 403-ACCESS-PERMANENTLY-DENIED</p>
            <p>Timestamp: {new Date().toISOString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
