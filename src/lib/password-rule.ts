// 회원가입 비밀번호 규칙 — 서버·클라이언트가 같이 쓴다 (지시어 없는 파일)
export const PASSWORD_HINT = '8자 이상, 영문·숫자·특수문자를 모두 포함해 주세요.';

export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return '비밀번호는 8자 이상이어야 해요.';
  if (pw.length > 100) return '비밀번호는 100자 이하로 입력해 주세요.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw) || !/[^A-Za-z0-9\s]/.test(pw)) {
    return '비밀번호에 영문, 숫자, 특수문자를 모두 포함해 주세요.';
  }
  return null;
}
