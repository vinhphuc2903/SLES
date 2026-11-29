import type { Page } from '@playwright/test'
export const longWord = 'ChuỗiDàiKhôngCóKhoảngTrắng'.repeat(8)
export async function mockStudent(page: Page, readable=false) {
 const longWord=readable?'Ôn tập học kỳ I': 'ChuỗiDàiKhôngCóKhoảngTrắng'.repeat(8)
 const now=()=>new Date().toISOString()
 const user={id:'student',username:'mobile_student',fullName:'Nguyễn Học Sinh '+longWord,role:'STUDENT',gradeId:'grade10',mustChangePassword:false}
 const subject={id:'subject',name:'Toán học '+longWord,description:'Môn học trên điện thoại',gradeName:'Khối 10',chapterCount:1}
 const chapter={id:'chapter',subjectId:'subject',name:'Đại số '+longWord,subjectName:subject.name,gradeName:'Khối 10',description:'Chương học responsive',displayOrder:1,status:'Published'}
 const questions=(count:number)=>Array.from({length:count},(_,i)=>({id:'q'+i,number:i+1,content:'Câu hỏi '+(i+1)+': '+longWord+'\nChọn một phương án phù hợp.',selectedOptionId:null as string|null,options:['A','B','C','D'].map(label=>({id:label+i,label,content:'Đáp án '+label+' '+longWord}))}))
 const practice={attemptId:'practice',chapterId:'chapter',totalQuestions:200,answeredQuestions:0,isSubmitted:false,questions:questions(200)}
 const examAttempt={attemptId:'exam-attempt',examId:'exam',status:'InProgress',startedAt:now(),expiresAt:new Date(Date.now()+1800000).toISOString(),serverNow:now(),remainingSeconds:1800,answeredQuestions:0,questions:questions(10)}
 const exam={id:'exam',name:'Kiểm tra '+longWord,chapterId:'chapter',chapterName:chapter.name,subjectName:subject.name,durationMinutes:30,status:'Active',startAt:now(),endAt:new Date(Date.now()+3600000).toISOString(),canStart:true,attemptId:null as string|null,attemptStatus:null as string|null,serverNow:now()}
 const state={authenticated:false,empty:false,error:false,loading:false,submissions:0,passwordChanges:0,logouts:0,user,practice,examAttempt}
 const result=(isExam:boolean)=>{const a=isExam?examAttempt:practice;return {...a,chapterId:'chapter',chapterName:chapter.name,subjectName:subject.name,startedAt:now(),completedAt:now(),submittedAt:now(),score:1,percentage:10,correctAnswers:1,incorrectAnswers:0,unansweredQuestions:a.questions.length-1,unansweredAnswers:a.questions.length-1,questions:a.questions.map(q=>({...q,questionId:q.id,isCorrect:q.selectedOptionId!==null,options:q.options.map((o,i)=>({...o,isCorrect:i===0}))}))}}
 await page.route(url=>url.pathname.startsWith('/api/'),async route=>{
  const url=new URL(route.request().url()),path=url.pathname,body=route.request().postDataJSON()??{}
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:data})
  const list=(items:unknown[])=>ok({items:state.empty?[]:items,page:1,pageSize:20,totalCount:state.empty?0:items.length})
  if(path==='/api/auth/login'){state.authenticated=true;return ok({accessToken:'fixture-token',user,accessTokenExpiresAt:examAttempt.expiresAt})}
  if(path==='/api/auth/refresh')return state.authenticated?ok({accessToken:'fixture-token',user,accessTokenExpiresAt:examAttempt.expiresAt}):ok({},401)
  if(path==='/api/auth/me')return ok(user)
  if(path==='/api/auth/logout'){state.authenticated=false;state.logouts++;return ok({})}
  if(path==='/api/auth/change-password'){state.authenticated=false;state.passwordChanges++;return ok({})}
  if(state.loading)await new Promise(r=>setTimeout(r,1500))
  if(state.error)return ok({error:{code:'unavailable',message:'Không tải được nội dung '+longWord}},503)
  if(path==='/api/student/subjects')return list([subject])
  if(path==='/api/student/subjects/subject')return ok(subject)
  if(path==='/api/chapters')return list([chapter])
  if(path==='/api/chapters/chapter')return ok({chapter,version:1,contentFormat:'Markdown',content:'# Nội dung lý thuyết\n\n'+longWord+'\n\n| Cột 1 | Cột 2 |\n|---|---|\n|'+longWord+'|'+longWord+'|\n\n```text\n'+longWord+'\n```\n\n![Hình minh họa](/mobile-illustration.svg)'})
  if(path==='/api/student/chapters/chapter/practice')return ok(practice)
  if(path==='/api/student/practice/history')return list([{attemptId:'practice',chapterId:'chapter',chapterName:chapter.name,startedAt:now(),submittedAt:practice.isSubmitted?now():null,score:practice.isSubmitted?1:null}])
  if(path==='/api/student/exams')return list([exam])
  if(path==='/api/student/exams/exam')return ok(exam)
  if(path==='/api/student/exams/history')return list([{attemptId:'exam-attempt',examId:'exam',examName:exam.name,chapterName:chapter.name,subjectName:subject.name,status:examAttempt.status,startedAt:now(),submittedAt:examAttempt.status==='Submitted'?now():null,score:examAttempt.status==='Submitted'?1:null}])
  if(path==='/api/student/exams/exam/start'){exam.attemptId='exam-attempt';exam.attemptStatus='InProgress';return ok({...examAttempt,serverNow:now()})}
  if(path.includes('/practice/')||path.includes('/exam-attempts/')){
   const isExam=path.includes('/exam-attempts/'),a=isExam?examAttempt:practice
   if(path.endsWith('/answer')){a.questions.find(q=>q.id===path.split('/')[6])!.selectedOptionId=body.selectedOptionId;a.answeredQuestions++;return ok({})}
   if(path.endsWith('/submit')){state.submissions++;if(isExam){examAttempt.status='Submitted';exam.attemptStatus='Submitted'}else practice.isSubmitted=true;return ok(result(isExam))}
   if(path.endsWith('/result'))return ok(result(isExam))
   return ok({...a,serverNow:now()})
  }
  throw new Error('Unexpected UI request: '+path)
 })
 await page.route('**/mobile-illustration.svg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><rect width="1600" height="400" fill="skyblue"/></svg>'}))
 return state
}
