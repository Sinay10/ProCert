'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  BookOpen,
  Search,
  ChevronRight,
  Brain,
  Database,
  Shield,
  Network,
  Cpu,
  Sparkles,
  Cloud,
  Building,
  Code,
  Settings,
  Crown,
  Zap,
  ArrowLeft,
} from 'lucide-react'
import { CertificationResourceList } from './certification-resource-list'

const CERTIFICATIONS = [
  {
    id: 'saa',
    code: 'SAA-C03',
    name: 'AWS Solutions Architect Associate',
    description: 'Designing resilient, cost-optimized, and high-performing distributed systems on AWS.',
    level: 'Associate',
    docsSummary: 'Exam guide · 18 study notes',
    icon: Building,
  },
  {
    id: 'dva',
    code: 'DVA-C02',
    name: 'AWS Developer Associate',
    description: 'Building, deploying, and debugging serverless and cloud-native applications.',
    level: 'Associate',
    docsSummary: 'Exam guide · 14 study notes',
    icon: Code,
  },
  {
    id: 'soa',
    code: 'SOA-C02',
    name: 'AWS SysOps Administrator Associate',
    description: 'Monitoring, automation, incident response, and operational excellence at scale.',
    level: 'Associate',
    docsSummary: 'Exam guide · 12 study notes',
    icon: Settings,
  },
  {
    id: 'sap',
    code: 'SAP-C02',
    name: 'AWS Solutions Architect Professional',
    description: 'Multi-account governance, hybrid networking, and complex enterprise migrations.',
    level: 'Professional',
    docsSummary: 'Exam guide · 16 study notes',
    icon: Crown,
  },
  {
    id: 'dop',
    code: 'DOP-C02',
    name: 'AWS DevOps Engineer Professional',
    description: 'CI/CD pipelines, infrastructure as code, observability, and automated security controls.',
    level: 'Professional',
    docsSummary: 'Exam guide · 15 study notes',
    icon: Zap,
  },
  {
    id: 'ccp',
    code: 'CLF-C02',
    name: 'AWS Cloud Practitioner',
    description: 'Core AWS cloud concepts, billing models, shared responsibility, and global infrastructure.',
    level: 'Foundational',
    docsSummary: 'Exam guide · 11 study notes',
    icon: Cloud,
  },
  {
    id: 'aip',
    code: 'AIF-C01',
    name: 'AWS AI Practitioner',
    description: 'Foundational generative AI, Bedrock model workflows, and responsible AI practices.',
    level: 'Foundational',
    docsSummary: 'Exam guide · 9 study notes',
    icon: Sparkles,
  },
  {
    id: 'mla',
    code: 'MLA-C01',
    name: 'AWS Machine Learning Engineer Associate',
    description: 'Data preparation, SageMaker training pipelines, deployment, and MLOps monitoring.',
    level: 'Associate',
    docsSummary: 'Exam guide · 10 study notes',
    icon: Brain,
  },
  {
    id: 'dea',
    code: 'DEA-C01',
    name: 'AWS Data Engineer Associate',
    description: 'Ingestion, Glue/EMR transformation, Redshift warehousing, and Lake Formation governance.',
    level: 'Associate',
    docsSummary: 'Exam guide · 12 study notes',
    icon: Database,
  },
  {
    id: 'ans',
    code: 'ANS-C01',
    name: 'AWS Advanced Networking Specialty',
    description: 'Transit Gateway, Direct Connect, BGP routing, and hybrid DNS architectures.',
    level: 'Specialty',
    docsSummary: 'Exam guide · 14 study notes',
    icon: Network,
  },
  {
    id: 'scs',
    code: 'SCS-C02',
    name: 'AWS Security Specialty',
    description: 'IAM policy engineering, KMS cryptography, GuardDuty detection, and incident response.',
    level: 'Specialty',
    docsSummary: 'Exam guide · 13 study notes',
    icon: Shield,
  },
  {
    id: 'mls',
    code: 'MLS-C01',
    name: 'AWS Machine Learning Specialty',
    description: 'Feature engineering, model tuning, and production ML inference architectures.',
    level: 'Specialty',
    docsSummary: 'Exam guide · 11 study notes',
    icon: Cpu,
  },
  {
    id: 'general',
    code: 'CORE',
    name: 'General AWS Reference Library',
    description: 'Well-Architected Framework pillars, cross-track whitepapers, and shared cheat sheets.',
    level: 'Mixed',
    docsSummary: 'Whitepapers · Reference sheets',
    icon: BookOpen,
  },
]

const LEVELS = ['all', 'Foundational', 'Associate', 'Professional', 'Specialty', 'Mixed']

export function ResourcesBrowser() {
  const [selectedCertification, setSelectedCertification] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState<string>('all')

  const filteredCertifications = CERTIFICATIONS.filter((cert) => {
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      cert.name.toLowerCase().includes(q) ||
      cert.description.toLowerCase().includes(q) ||
      cert.code.toLowerCase().includes(q)
    const matchesLevel = levelFilter === 'all' || cert.level === levelFilter
    return matchesSearch && matchesLevel
  })

  if (selectedCertification) {
    const certification = CERTIFICATIONS.find((c) => c.id === selectedCertification)
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-secondary-200/80">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedCertification(null)}
            className="self-start gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Certifications</span>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-secondary-100 text-secondary-700">
                {certification?.code}
              </span>
              <span className="text-xs text-secondary-500">{certification?.level}</span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-secondary-900 mt-1">
              {certification?.name}
            </h1>
            <p className="text-sm text-secondary-500 mt-0.5">{certification?.description}</p>
          </div>
        </div>

        <CertificationResourceList certificationId={selectedCertification} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-secondary-900">Resources</h1>
          <p className="text-sm text-secondary-500 mt-1">
            Curated AWS exam blueprints, service guides, and study notes indexed for RAG search
          </p>
        </div>
        <span className="font-mono text-xs text-secondary-500">
          {filteredCertifications.length} of {CERTIFICATIONS.length} tracks
        </span>
      </div>

      {/* Search + Horizontal Level Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary-400" />
          <Input
            placeholder="Filter by exam name or code (e.g. SAA-C03)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by level">
          {LEVELS.map((level) => {
            const active = levelFilter === level
            return (
              <button
                key={level}
                type="button"
                onClick={() => setLevelFilter(level)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-secondary-900 text-white'
                    : 'bg-white border border-secondary-200 text-secondary-600 hover:text-secondary-900 hover:border-secondary-300'
                }`}
              >
                {level === 'all' ? 'All Levels' : level}
              </button>
            )
          })}
        </div>
      </div>

      {/* Certification Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCertifications.map((certification) => {
          const Icon = certification.icon
          return (
            <button
              key={certification.id}
              type="button"
              onClick={() => setSelectedCertification(certification.id)}
              className="group text-left rounded-xl border border-secondary-200/90 bg-white p-5 flex flex-col justify-between hover:border-secondary-400/80 transition-colors shadow-[0_1px_2px_rgba(17,19,24,0.03)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-secondary-100 text-secondary-800 group-hover:bg-primary-50 group-hover:text-primary-700 transition-colors">
                      {certification.code}
                    </span>
                    <span className="text-[11px] font-medium text-secondary-500">
                      {certification.level}
                    </span>
                  </div>
                  <Icon
                    className="h-4 w-4 text-secondary-400 group-hover:text-secondary-700 transition-colors flex-shrink-0"
                    strokeWidth={1.75}
                  />
                </div>

                <h2 className="text-[15px] font-semibold tracking-tight text-secondary-900 leading-snug">
                  {certification.name}
                </h2>
                <p className="mt-1.5 text-xs text-secondary-500 leading-relaxed line-clamp-2">
                  {certification.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-secondary-100 flex items-center justify-between text-[11px] text-secondary-500">
                <span className="font-mono">{certification.docsSummary}</span>
                <ChevronRight className="h-3.5 w-3.5 text-secondary-300 group-hover:text-secondary-700 group-hover:translate-x-0.5 transition-all" />
              </div>
            </button>
          )
        })}
      </div>

      {filteredCertifications.length === 0 && (
        <div className="rounded-xl border border-secondary-200/90 bg-white text-center py-12 px-4">
          <BookOpen className="h-8 w-8 text-secondary-300 mx-auto mb-3" strokeWidth={1.5} />
          <h3 className="text-sm font-semibold text-secondary-900 mb-1">
            No certifications found
          </h3>
          <p className="text-xs text-secondary-500">
            Try adjusting your search query or level filter
          </p>
        </div>
      )}
    </div>
  )
}
