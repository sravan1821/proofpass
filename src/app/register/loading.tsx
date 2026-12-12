export default function RegisterLoading() {
  return (
    <main
      className="min-h-screen flex items-center justify-center p-4 py-12"
      style={{
        background:
          "radial-gradient(circle at 30% 20%, rgba(212,21,20,0.15), transparent 40%), linear-gradient(180deg, #080808 0%, #0a0a0a 42%, #080808 100%)",
      }}
    >
      <div className="w-full max-w-2xl animate-fade-in">
        {/* Header skeleton */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-full animate-shimmer"
              style={{ background: "rgba(212,21,20,0.22)" }}
            />
            <div
              className="h-7 rounded-lg animate-shimmer"
              style={{
                width: "260px",
                background: "rgba(255,255,255,0.06)",
              }}
            />
          </div>
          <div
            className="h-4 rounded-lg mx-auto animate-shimmer"
            style={{
              width: "340px",
              background: "rgba(255,255,255,0.04)",
              marginTop: "8px",
            }}
          />
        </div>

        {/* Card skeleton */}
        <div
          className="glass-card"
          style={{ padding: "32px" }}
        >
          {/* Section title */}
          <div
            className="h-4 rounded animate-shimmer"
            style={{
              width: "160px",
              background: "rgba(205,203,202,0.12)",
              marginBottom: "20px",
            }}
          />

          {/* Input row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            {[1, 2, 3, 4].map((i) => (
              <div key={i}>
                <div
                  className="h-3 rounded animate-shimmer"
                  style={{
                    width: "80px",
                    background: "rgba(255,255,255,0.06)",
                    marginBottom: "8px",
                  }}
                />
                <div
                  className="h-12 rounded-xl animate-shimmer"
                  style={{
                    background: "rgba(8,8,8,0.84)",
                    border: "1px solid rgba(205,203,202,0.14)",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Section title 2 */}
          <div
            className="h-4 rounded animate-shimmer"
            style={{
              width: "180px",
              background: "rgba(205,203,202,0.12)",
              marginBottom: "20px",
            }}
          />

          {/* Input row 2 */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            {[1, 2].map((i) => (
              <div key={i}>
                <div
                  className="h-3 rounded animate-shimmer"
                  style={{
                    width: "100px",
                    background: "rgba(255,255,255,0.06)",
                    marginBottom: "8px",
                  }}
                />
                <div
                  className="h-12 rounded-xl animate-shimmer"
                  style={{
                    background: "rgba(8,8,8,0.84)",
                    border: "1px solid rgba(205,203,202,0.14)",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Button skeleton */}
          <div
            className="h-12 rounded-full animate-shimmer"
            style={{
              background: "linear-gradient(135deg, rgba(212,21,20,0.34), rgba(138,12,11,0.24))",
              marginTop: "16px",
            }}
          />
        </div>
      </div>
    </main>
  );
}
