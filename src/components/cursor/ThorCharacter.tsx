export function ThorCharacter() {
  return (
    <svg
      viewBox="0 0 16 24"
      aria-hidden="true"
      className="thor-cursor-body"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="pointerMetal" x2="100%" y2="65%">
          <stop stopColor="#835f60" />
          <stop offset=".44" stopColor="#f3cec1" />
          <stop offset=".72" stopColor="#9697ad" />
          <stop offset="1" stopColor="#55414a" />
        </linearGradient>
        <linearGradient id="pointerCrystal" x2="80%" y2="100%">
          <stop stopColor="#4799ec" />
          <stop offset=".55" stopColor="#89ffff" />
          <stop offset="1" stopColor="#00baff" />
        </linearGradient>
      </defs>
      <path fill="url(#pointerMetal)" d="M1 1 14.5 14 10 23 1 19.5Z" />
      <path fill="#71545a" d="M1 1 4 8 4 17 1 19.5Z" />
      <path fill="#473844" d="M1 19.5 4 17 8.6 18.6 10 23Z" />
      <path fill="#352c40" d="M14.5 14 11 14 8.6 18.6 10 23Z" />
      <path fill="none" stroke="#f7dbd5" strokeWidth=".55" d="M1 19.5 4 17 4 8 11 14 14.5 14M8.6 18.6 10 23" />
      <path fill="url(#pointerCrystal)" stroke="#163557" strokeWidth="1" d="M4 8 11 14 8.6 18.6 4 17Z" />
      <path fill="#0089de" d="M4.6 16.6 10.1 14.2 8.3 17.9Z" />
      <path fill="none" stroke="#281f29" strokeWidth="1.1" d="M1 1 14.5 14 10 23 1 19.5Z" />
    </svg>
  );
}
