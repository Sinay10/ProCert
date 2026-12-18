import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios'
import { getSession } from 'next-auth/react'
import { mockDataStore } from '@/lib/mock-data-store'

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  'http://localhost:3000/api'
).replace(/\/$/, '')

export const isDemoMode = (): boolean =>
  process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

export const API_ENDPOINTS = {
  AUTH_REGISTER: '/auth/register',
  AUTH_LOGIN: '/auth/login',
  AUTH_FORGOT_PASSWORD: '/auth/forgot-password',
  AUTH_CONFIRM_FORGOT_PASSWORD: '/auth/confirm-forgot-password',
  PROFILE: (userId: string) => `/profile/${encodeURIComponent(userId)}`,
  CHAT_MESSAGE: '/chat/message',
  CHAT_CONVERSATION: (conversationId: string) =>
    `/chat/conversation/${encodeURIComponent(conversationId)}`,
  RESOURCES: (certificationId: string) =>
    `/resources/${encodeURIComponent(certificationId)}`,
  QUIZ_GENERATE: '/quiz/generate',
  QUIZ_SUBMIT: '/quiz/submit',
  QUIZ_HISTORY: (userId: string) => `/quiz/history/${encodeURIComponent(userId)}`,
  QUIZ_DETAIL: (quizId: string) => `/quiz/${encodeURIComponent(quizId)}`,
  PROGRESS: (userId: string) => `/progress/${encodeURIComponent(userId)}/dashboard`,
  PROGRESS_INTERACTION: '/progress/interaction',
  ANALYTICS: (userId: string) => `/progress/${encodeURIComponent(userId)}/analytics`,
  RECOMMENDATIONS: (userId: string) =>
    `/recommendations/${encodeURIComponent(userId)}`,
  RECOMMENDATION_FEEDBACK: '/recommendations/feedback',
  STUDY_PATH: (userId: string, certification: string) =>
    `/recommendations/${encodeURIComponent(userId)}/study-path?certification=${encodeURIComponent(certification)}`,
} as const

const DEMO_QUESTIONS = [
  {
    question_id: 'demo-q1',
    question_text:
      'How can EC2 instances in a private subnet access Amazon S3 without routing traffic through a NAT gateway?',
    options: [
      'A) Configure an S3 Gateway VPC Endpoint and associate it with the private route table',
      'B) Attach an Internet Gateway directly to the private subnet',
      'C) Enable S3 Transfer Acceleration on the bucket',
      'D) Assign Elastic IP addresses to each private EC2 instance',
    ],
    correct_answer: 'A',
    explanation:
      'An S3 Gateway VPC Endpoint routes traffic privately over the AWS backbone via the VPC route table with no NAT gateway data-processing charges.',
    category: 'VPC Networking',
  },
  {
    question_id: 'demo-q2',
    question_text:
      'Which Amazon S3 storage class automatically moves objects between access tiers when access patterns are unknown or changing?',
    options: [
      'A) S3 Standard-IA',
      'B) S3 Intelligent-Tiering',
      'C) S3 Glacier Instant Retrieval',
      'D) S3 One Zone-IA',
    ],
    correct_answer: 'B',
    explanation:
      'S3 Intelligent-Tiering monitors access patterns and automatically transitions objects between Frequent, Infrequent, and Archive tiers without retrieval fees.',
    category: 'Storage',
  },
  {
    question_id: 'demo-q3',
    question_text:
      'What happens when an AWS Organizations Service Control Policy (SCP) explicitly denies an action that an IAM identity policy allows?',
    options: [
      'A) The IAM identity policy takes precedence',
      'B) The action is denied because explicit denies always override allows',
      'C) Only the account root user can override the SCP',
      'D) The action succeeds if the user has MFA enabled',
    ],
    correct_answer: 'B',
    explanation:
      'SCPs define the maximum available permissions for member accounts. An explicit deny in an SCP overrides any allow in an IAM policy, including for the member account root user.',
    category: 'IAM & Security',
  },
  {
    question_id: 'demo-q4',
    question_text:
      'Which Amazon RDS feature provides synchronous replication and automatic failover across Availability Zones?',
    options: [
      'A) Read Replicas',
      'B) Multi-AZ DB Instance Deployment',
      'C) RDS Proxy',
      'D) Automated Cross-Region Snapshots',
    ],
    correct_answer: 'B',
    explanation:
      'RDS Multi-AZ synchronously replicates data to a standby instance in another AZ and automatically updates the DNS endpoint during failover.',
    category: 'Databases',
  },
  {
    question_id: 'demo-q5',
    question_text:
      'Which AWS Lambda setting eliminates cold starts for latency-sensitive production APIs?',
    options: [
      'A) Reserved Concurrency',
      'B) Provisioned Concurrency',
      'C) Dead-Letter Queues',
      'D) Asynchronous Invocation Retries',
    ],
    correct_answer: 'B',
    explanation:
      'Provisioned Concurrency keeps a configured number of execution environments initialized and ready to respond in double-digit milliseconds.',
    category: 'Serverless',
  },
]

function demoChatResponse(payload: any) {
  const query = String(payload?.message || '').toLowerCase()
  const mode = payload?.mode === 'enhanced' ? 'enhanced' : 'rag'
  const cert = (payload?.certification || 'AWS Solutions Architect Associate')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c: string) => c.toUpperCase())

  let response =
    `Based on the curated ${cert} study guides:\n\n` +
    `• Follow the AWS Well-Architected pillars—especially least-privilege IAM, Multi-AZ resilience, and decoupling with SQS/EventBridge.\n` +
    `• Prefer managed services (Cognito, DynamoDB, S3, API Gateway) to reduce operational overhead.\n` +
    `• Watch for exam keywords like "lowest operational overhead" (serverless/managed) vs "most cost-effective" (S3 lifecycle/Spot/Gateway endpoints).`

  let sources = [`Sample: ${cert} Study Notes`, 'Sample: AWS Well-Architected Summary']

  if (
    query.includes('s3') &&
    (query.includes('private') || query.includes('nat') || query.includes('endpoint') || query.includes('gateway'))
  ) {
    response =
      'To reach Amazon S3 from EC2 instances in a private subnet without a NAT gateway:\n\n' +
      '• Create an S3 Gateway VPC Endpoint in the same VPC and associate it with the private subnet route table (AWS adds a prefix-list route automatically).\n' +
      '• Traffic stays on the AWS private network with zero NAT gateway hourly or per-GB data-processing charges.\n' +
      '• Restrict bucket access to that endpoint with an aws:SourceVpce condition in the S3 bucket policy, and enforce TLS via aws:SecureTransport.'
    sources = ['Sample: SAA VPC Networking Notes', 'Sample: AWS S3 Security Notes']
  } else if (query.includes('s3') || query.includes('storage')) {
    response =
      'For Amazon S3 exam scenarios:\n\n' +
      '• Use S3 Intelligent-Tiering when access patterns are unpredictable.\n' +
      '• Use S3 Gateway VPC Endpoints to reach S3 privately from private subnets without NAT gateway charges.\n' +
      '• Enforce TLS with an aws:SecureTransport bucket policy and Block Public Access at the bucket/account level.'
    sources = ['Sample: SAA Storage & S3 Notes', 'Sample: AWS S3 Security Notes']
  } else if (query.includes('vpc') || query.includes('network') || query.includes('security group') || query.includes('nacl')) {
    response =
      'For VPC networking on AWS certifications:\n\n' +
      '• VPC Peering is non-transitive—use AWS Transit Gateway for hub-and-spoke multi-VPC topologies.\n' +
      '• Security Groups are stateful (return traffic allowed automatically) and operate at the ENI/instance level; Network ACLs are stateless, evaluate numbered rules in order, and operate at the subnet level.\n' +
      '• Use Interface Endpoints (AWS PrivateLink) for services like Bedrock/SQS and Gateway Endpoints for S3/DynamoDB.'
    sources = ['Sample: SAA VPC Networking Notes', 'Sample: ANS Hybrid Connectivity Notes']
  } else if (query.includes('lambda') || query.includes('serverless')) {
    response =
      'For AWS Lambda & serverless design:\n\n' +
      '• Use Provisioned Concurrency to eliminate cold starts; Reserved Concurrency caps max scale and protects downstream databases.\n' +
      '• Keep Lambda outside a VPC unless it needs private subnet access (e.g., RDS) to avoid ENI/NAT overhead.\n' +
      '• Package shared dependencies in Lambda Layers built for manylinux2014_x86_64.'
    sources = ['Sample: DVA Serverless Notes', 'Sample: Lambda Performance Notes']
  }

  if (mode === 'enhanced') {
    sources = [...sources, 'Sample: General AWS Context']
  }

  return {
    response,
    sources,
    mode_used: mode,
    conversation_id: payload?.conversation_id || `demo-conv-${Date.now()}`,
  }
}

function handleDemoRequest<T>(method: string, url: string, data?: any): T {
  if (method === 'POST' && url.startsWith('/chat/message')) {
    return demoChatResponse(data) as T
  }
  if (method === 'POST' && url.startsWith('/quiz/generate')) {
    const count = Math.min(Number(data?.count) || 5, DEMO_QUESTIONS.length)
    const questions = DEMO_QUESTIONS.slice(0, count)
    return {
      quiz_id: `demo-quiz-${Date.now()}`,
      questions,
      metadata: {
        certification_type: data?.certification_type || 'SAA',
        difficulty: data?.difficulty || 'mixed',
        count: questions.length,
      },
    } as T
  }
  if (method === 'POST' && url.startsWith('/quiz/submit')) {
    const submitted: Array<{ question_id: string; selected_answer: string }> =
      data?.answers || []
    const results = submitted.map((ans) => {
      const q =
        DEMO_QUESTIONS.find((item) => item.question_id === ans.question_id) ||
        DEMO_QUESTIONS[0]
      const isCorrect = ans.selected_answer === q.correct_answer
      return {
        question_id: q.question_id,
        question_text: q.question_text,
        options: q.options,
        user_answer: ans.selected_answer || 'Unanswered',
        correct_answer: q.correct_answer,
        is_correct: isCorrect,
        explanation: q.explanation,
        category: q.category,
      }
    })
    const correctCount = results.filter((r) => r.is_correct).length
    const total = results.length || 1
    const percentage = Math.round((correctCount / total) * 100)
    mockDataStore.completeQuiz({
      certification: 'AWS Solutions Architect',
      score: percentage,
      total_questions: total,
      correct_answers: correctCount,
    })
    return {
      quiz_id: data?.quiz_id || 'demo-quiz',
      score: percentage,
      correct_answers: correctCount,
      total_questions: total,
      percentage,
      results,
      completed_at: new Date().toISOString(),
      performance_summary: {
        passed: percentage >= 72,
        grade: percentage >= 90 ? 'A' : percentage >= 80 ? 'B' : percentage >= 70 ? 'C' : 'D',
        time_taken: '3m 20s',
      },
    } as T
  }
  if (method === 'GET' && url.startsWith('/quiz/history/')) {
    return {
      quizzes: [
        {
          quiz_id: 'demo-quiz-1',
          certification: 'aws-solutions-architect-associate',
          difficulty: 'mixed',
          score: 90,
          questions_count: 10,
          completed_at: '2025-08-17T14:20:00Z',
          time_taken: 720,
        },
        {
          quiz_id: 'demo-quiz-2',
          certification: 'aws-developer-associate',
          difficulty: 'intermediate',
          score: 84,
          questions_count: 10,
          completed_at: '2025-08-15T10:05:00Z',
          time_taken: 840,
        },
      ],
      statistics: {
        total_quizzes: 2,
        average_score: 87,
        best_score: 90,
        total_questions_answered: 20,
        by_certification: {
          'aws-solutions-architect-associate': {
            count: 1,
            average_score: 90,
            best_score: 90,
          },
          'aws-developer-associate': {
            count: 1,
            average_score: 84,
            best_score: 84,
          },
        },
      },
    } as T
  }
  if (method === 'GET' && url.startsWith('/resources/')) {
    const cert = decodeURIComponent(url.replace('/resources/', '')).toUpperCase()
    return {
      certification: cert.toLowerCase(),
      bucket: 'procert-materials-demo',
      resources: [
        {
          key: `materials/${cert.toLowerCase()}/${cert}_Exam_Guide.pdf`,
          name: `${cert} Official Exam Guide.pdf`,
          size: 1_450_200,
          lastModified: '2025-08-10T09:00:00Z',
          contentType: 'application/pdf',
        },
        {
          key: `materials/${cert.toLowerCase()}/${cert}_Sample_Questions.pdf`,
          name: `${cert} Practice Questions & Explanations.pdf`,
          size: 892_400,
          lastModified: '2025-08-12T15:30:00Z',
          contentType: 'application/pdf',
        },
        {
          key: `materials/${cert.toLowerCase()}/${cert}_Architecture_Notes.pdf`,
          name: `${cert} Architecture Deep-Dive Notes.pdf`,
          size: 2_104_800,
          lastModified: '2025-08-14T11:15:00Z',
          contentType: 'application/pdf',
        },
      ],
      total: 3,
    } as T
  }
  if (method === 'GET' && url.includes('/analytics')) {
    return mockDataStore.analytics as T
  }
  if (method === 'GET' && url.startsWith('/progress/')) {
    return mockDataStore.progress as T
  }
  if (method === 'GET' && url.includes('/study-path')) {
    return mockDataStore.studyPath as T
  }
  if (method === 'GET' && url.startsWith('/recommendations/')) {
    return {
      recommendations: mockDataStore.recommendations,
      reasoning: ['Generated from interactive demo quiz & study history'],
    } as T
  }
  return { success: true } as T
}

class ApiClient {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30_000,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    })

    this.client.interceptors.request.use(async (config) => {
      if (typeof window !== 'undefined') {
        const session = await getSession()
        if (session?.accessToken) {
          config.headers.Authorization = `Bearer ${session.accessToken}`
        }
      }
      return config
    })
  }

  async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    if (isDemoMode()) return handleDemoRequest<T>('GET', url)
    const response = await this.client.get<T>(url, config)
    return response.data
  }

  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    if (isDemoMode()) return handleDemoRequest<T>('POST', url, data)
    const response = await this.client.post<T>(url, data, config)
    return response.data
  }

  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    if (isDemoMode()) return handleDemoRequest<T>('PUT', url, data)
    const response = await this.client.put<T>(url, data, config)
    return response.data
  }

  async delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    if (isDemoMode()) return handleDemoRequest<T>('DELETE', url)
    const response = await this.client.delete<T>(url, config)
    return response.data
  }
}

export const apiClient = new ApiClient()
